from __future__ import annotations

from abc import ABC, abstractmethod
from collections import OrderedDict
import datetime
import threading
import time
from typing import Dict, List, Optional

import pandas as pd
import yfinance as yf

import market_data


class PriceUnavailableError(Exception):
    """Raised when the market data provider fails or is unreachable (maps to HTTP 503)."""


class TickerNotFoundError(Exception):
    """Raised when the provider returns no data for a valid-format ticker (maps to HTTP 404)."""


class StalePriceError(Exception):
    """Raised when a quote is stale and cannot be used for trading."""


class BoundedTTLCache:
    """Thread-safe bounded LRU+TTL cache with per-key TTL support."""

    def __init__(self, maxsize: int = 500):
        self.maxsize = max(1, int(maxsize))
        self._data: OrderedDict[str, tuple[float, dict]] = OrderedDict()
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[dict]:
        now = time.monotonic()
        with self._lock:
            entry = self._data.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if expires_at is not None and now >= expires_at:
                del self._data[key]
                return None
            self._data.move_to_end(key)
            return dict(value)

    def set(self, key: str, value: dict, ttl: Optional[float]) -> None:
        expires_at = (time.monotonic() + float(ttl)) if ttl is not None else None
        with self._lock:
            if key in self._data:
                del self._data[key]
            elif len(self._data) >= self.maxsize:
                self._data.popitem(last=False)
            self._data[key] = (expires_at, dict(value))

    def clear(self) -> None:
        with self._lock:
            self._data.clear()

    def __len__(self) -> int:
        with self._lock:
            return len(self._data)


def _extract_last_close_and_index(df: pd.DataFrame, ticker: str) -> Optional[tuple[float, object]]:
    """Extract the most recent non-NaN Close price and index timestamp from a yfinance DataFrame."""
    if df is None or df.empty or "Close" not in df.columns:
        return None
    col_df = df["Close"]
    if isinstance(col_df, pd.Series):
        series = col_df.dropna()
    elif ticker in col_df.columns:
        series = col_df[ticker].dropna()
    else:
        clean_cols = {str(col).split(".")[0]: col for col in col_df.columns}
        ticker_base = ticker.split(".")[0]
        if ticker_base in clean_cols:
            series = col_df[clean_cols[ticker_base]].dropna()
        else:
            return None

    if series.empty:
        return None
    val = series.iloc[-1]
    if pd.isna(val):
        return None
    return float(val), series.index[-1]


def _format_as_of(last_idx: object) -> str:
    if isinstance(last_idx, pd.Timestamp):
        dt = last_idx.tz_localize(market_data.IST) if last_idx.tzinfo is None else last_idx.tz_convert(market_data.IST)
    elif isinstance(last_idx, datetime.datetime):
        dt = last_idx.replace(tzinfo=market_data.IST) if last_idx.tzinfo is None else last_idx.astimezone(market_data.IST)
    else:
        dt = pd.to_datetime(last_idx).tz_localize(market_data.IST)
    return dt.isoformat()


class PriceProvider(ABC):
    """Pluggable market data provider interface (default: YFinancePriceProvider)."""

    name: str = "unknown"

    @abstractmethod
    def fetch_quote(self, ticker: str, market_status: dict) -> dict:
        """Fetch a single quote dict: {price, as_of, source, is_stale, market_status}."""

    @abstractmethod
    def fetch_quotes(self, tickers: List[str], market_status: dict) -> Dict[str, Optional[dict]]:
        """Batch fetch quote dicts for multiple tickers; unavailable tickers map to None."""


class YFinancePriceProvider(PriceProvider):
    """Default PriceProvider backed by yfinance."""

    name: str = "yfinance"

    def fetch_quote(self, ticker: str, market_status: dict) -> dict:
        market_open = bool(market_status.get("open", False))
        session = market_status.get("session", "closed")

        price_found: Optional[float] = None
        as_of_str: Optional[str] = None
        is_stale: bool = False
        had_provider_error = False

        try:
            hist = market_data.fetch_history(ticker, period="5d", interval="1d")
            if hist is not None and not hist.empty and "Close" in hist.columns:
                closes = hist["Close"].dropna()
                if not closes.empty and not pd.isna(closes.iloc[-1]):
                    price_found = float(closes.iloc[-1])
                    fresh_info = market_data.freshness(hist, "1d", market_open)
                    as_of_str = fresh_info["as_of"]
                    is_stale = fresh_info["is_stale"]

            if market_open:
                try:
                    m1 = market_data.fetch_history(ticker, period="1d", interval="1m")
                    if m1 is not None and not m1.empty and not m1["Close"].dropna().empty:
                        price_found = float(m1["Close"].dropna().iloc[-1])
                        fresh_m1 = market_data.freshness(m1, "1m", market_open)
                        as_of_str = fresh_m1["as_of"]
                        is_stale = fresh_m1["is_stale"]
                except Exception:
                    pass

            if price_found is None:
                stock = yf.Ticker(ticker)
                fast_info = getattr(stock, "fast_info", None)
                if fast_info is not None and "last_price" in fast_info:
                    p = fast_info["last_price"]
                    if p is not None and not pd.isna(p):
                        price_found = float(p)
                        as_of_str = market_status.get("now_ist") or datetime.datetime.now(market_data.IST).isoformat()
                        is_stale = False
                if price_found is None:
                    info = getattr(stock, "info", None) or {}
                    p = info.get("regularMarketPrice") or info.get("currentPrice") or info.get("navPrice")
                    if p is not None and not pd.isna(p):
                        price_found = float(p)
                        as_of_str = market_status.get("now_ist") or datetime.datetime.now(market_data.IST).isoformat()
                        is_stale = False
        except Exception as exc:
            had_provider_error = True
            raise PriceUnavailableError(f"Provider error for {ticker}: {exc}") from exc

        if price_found is None:
            if had_provider_error:
                raise PriceUnavailableError(f"Provider error for {ticker}")
            raise TickerNotFoundError(f"No market data found for ticker '{ticker}'.")

        return {
            "price": float(price_found),
            "as_of": as_of_str or datetime.datetime.now(market_data.IST).isoformat(),
            "source": self.name,
            "is_stale": bool(is_stale),
            "market_status": session,
        }

    def fetch_quotes(self, tickers: List[str], market_status: dict) -> Dict[str, Optional[dict]]:
        if not tickers:
            return {}

        market_open = bool(market_status.get("open", False))
        session = market_status.get("session", "closed")
        period, interval = ("1d", "1m") if market_open else ("5d", "1d")

        results: Dict[str, Optional[dict]] = {t: None for t in tickers}
        df: Optional[pd.DataFrame] = None
        try:
            df = yf.download(tickers, period=period, interval=interval, progress=False)
            if (df is None or df.empty) and market_open:
                period, interval = "5d", "1d"
                df = yf.download(tickers, period=period, interval=interval, progress=False)
        except Exception:
            df = None

        if df is not None and not df.empty:
            for ticker in tickers:
                try:
                    extracted = _extract_last_close_and_index(df, ticker)
                    if extracted is None:
                        continue
                    price_val, last_idx = extracted
                    prev_close_val: Optional[float] = None
                    try:
                        col_df = df["Close"]
                        series = col_df.dropna() if isinstance(col_df, pd.Series) else col_df[ticker].dropna()
                        if len(series) >= 2 and not pd.isna(series.iloc[-2]):
                            prev_close_val = float(series.iloc[-2])
                    except Exception:
                        prev_close_val = None
                    single_df = pd.DataFrame({"Close": [price_val]}, index=[last_idx])
                    fresh_info = market_data.freshness(single_df, interval, market_open)
                    results[ticker] = {
                        "price": float(price_val),
                        "prev_close": prev_close_val,
                        "as_of": _format_as_of(last_idx),
                        "source": self.name,
                        "is_stale": bool(fresh_info["is_stale"]),
                        "market_status": session,
                    }
                except Exception:
                    continue

        return results


class PriceService:
    """Single entry point for fetching, batching, and caching stock quotes."""

    def __init__(self, provider: Optional[PriceProvider] = None, maxsize: int = 500):
        self.provider: PriceProvider = provider or YFinancePriceProvider()
        self._cache = BoundedTTLCache(maxsize=maxsize)
        self._last_known = BoundedTTLCache(maxsize=maxsize)

    def set_provider(self, provider: PriceProvider) -> None:
        self.provider = provider
        self._cache.clear()

    def clear_cache(self) -> None:
        self._cache.clear()

    def _ttl_for(self, market_status: dict) -> int:
        return 30 if market_status.get("open") else 300

    def get_quote(self, ticker: str) -> dict:
        m_status = market_data.get_market_status()
        ttl = self._ttl_for(m_status)
        cached = self._cache.get(ticker)
        if cached is not None:
            return cached

        quote = self.provider.fetch_quote(ticker, m_status)
        self._cache.set(ticker, quote, ttl=ttl)
        self._last_known.set(ticker, quote, ttl=86400)
        return quote

    def get_quotes(self, tickers: List[str]) -> Dict[str, Optional[dict]]:
        unique_tickers = list(dict.fromkeys(tickers))
        if not unique_tickers:
            return {}

        m_status = market_data.get_market_status()
        ttl = self._ttl_for(m_status)

        out: Dict[str, Optional[dict]] = {}
        missing: List[str] = []
        for t in unique_tickers:
            cached = self._cache.get(t)
            if cached is not None:
                out[t] = cached
            else:
                missing.append(t)

        if missing:
            fetched = self.provider.fetch_quotes(missing, m_status)
            for t in missing:
                q = fetched.get(t)
                if q is not None:
                    self._cache.set(t, q, ttl=ttl)
                    self._last_known.set(t, q, ttl=86400)
                out[t] = q

        return out

    def get_last_known_quote(self, ticker: str) -> Optional[dict]:
        """Return last known quote marked is_stale=True for non-trading read views only."""
        cached = self._last_known.get(ticker)
        if cached is None:
            return None
        stale_copy = dict(cached)
        stale_copy["is_stale"] = True
        return stale_copy


_default_service = PriceService()


def get_quote(ticker: str) -> dict:
    return _default_service.get_quote(ticker)


def get_quotes(tickers: List[str]) -> Dict[str, Optional[dict]]:
    return _default_service.get_quotes(tickers)


def get_last_known_quote(ticker: str) -> Optional[dict]:
    return _default_service.get_last_known_quote(ticker)


def set_provider(provider: PriceProvider) -> None:
    _default_service.set_provider(provider)


def clear_cache() -> None:
    _default_service.clear_cache()
