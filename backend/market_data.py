import datetime
import json
from pathlib import Path
from zoneinfo import ZoneInfo
import pandas as pd
import yfinance as yf

# Indian Standard Timezone (Asia/Kolkata)
IST = ZoneInfo("Asia/Kolkata")
_HOLIDAYS_PATH = Path(__file__).resolve().parent / "nse_holidays.json"


def load_nse_holidays() -> set[str]:
    """Load NSE/BSE holiday dates (YYYY-MM-DD) from nse_holidays.json."""
    try:
        if _HOLIDAYS_PATH.exists():
            data = json.loads(_HOLIDAYS_PATH.read_text(encoding="utf-8"))
            return {str(d).strip() for d in data.get("holidays", []) if str(d).strip()}
    except Exception:
        pass
    return set()

# Note: Official NSE/BSE trading sessions run Monday to Friday from 09:15 to 15:30 IST.
# Exchange holidays are not hardcoded; the timestamp of the last data bar from the market data provider
# is the true source of truth.
def get_market_status(now: datetime.datetime | None = None) -> dict:
    """
    Computes current Indian market session status.
    Returns: {"open": bool, "session": "open" | "closed" | "weekend", "now_ist": str}
    """
    if now is None:
        now = datetime.datetime.now(IST)
    elif now.tzinfo is None:
        now = now.replace(tzinfo=IST)
    else:
        now = now.astimezone(IST)

    # Monday = 0, Sunday = 6
    weekday = now.weekday()
    if weekday in (5, 6):
        return {
            "open": False,
            "session": "weekend",
            "now_ist": now.isoformat()
        }

    if now.date().isoformat() in load_nse_holidays():
        return {
            "open": False,
            "session": "holiday",
            "now_ist": now.isoformat()
        }

    market_open_time = datetime.time(9, 15)
    market_close_time = datetime.time(15, 30)
    current_time = now.time()

    if market_open_time <= current_time <= market_close_time:
        return {
            "open": True,
            "session": "open",
            "now_ist": now.isoformat()
        }
    else:
        return {
            "open": False,
            "session": "closed",
            "now_ist": now.isoformat()
        }


def fetch_history(ticker: str, period: str = "3mo", interval: str = "1d") -> pd.DataFrame:
    """
    Fetches real traded historical prices from yfinance without dividend adjustments.
    """
    stock = yf.Ticker(ticker)
    hist = stock.history(period=period, interval=interval, auto_adjust=False)
    if hist is not None and not hist.empty and 'Close' in hist.columns:
        hist = hist.dropna(subset=['Close'])
    return hist if hist is not None else pd.DataFrame()


def cache_ttl_seconds(period: str, market_open: bool) -> int:
    """
    Calculates cache TTL based on period and market session.
    Intraday periods (1m/5m/15m): 30s when open, 600s when closed.
    Daily periods: 60s when open, 900s when closed.
    """
    clean_period = str(period).lower().strip()
    is_intraday = clean_period in ["1d", "current_day", "today", "current day"]

    if is_intraday:
        return 30 if market_open else 600
    else:
        return 60 if market_open else 900


def freshness(df: pd.DataFrame, interval: str, market_open: bool, now: datetime.datetime | None = None) -> dict:
    """
    Determines freshness of historical data.
    Returns: {"as_of": ISO string with IST offset, "is_stale": bool}
    """
    if now is None:
        now = datetime.datetime.now(IST)
    elif now.tzinfo is None:
        now = now.replace(tzinfo=IST)
    else:
        now = now.astimezone(IST)

    if df is None or df.empty:
        return {
            "as_of": now.isoformat(),
            "is_stale": True
        }

    last_idx = df.index[-1]

    # Convert last index to IST with offset
    if isinstance(last_idx, pd.Timestamp):
        if last_idx.tzinfo is None:
            last_dt = last_idx.tz_localize(IST)
        else:
            last_dt = last_idx.tz_convert(IST)
    elif isinstance(last_idx, datetime.datetime):
        if last_idx.tzinfo is None:
            last_dt = last_idx.replace(tzinfo=IST)
        else:
            last_dt = last_idx.astimezone(IST)
    else:
        last_dt = pd.to_datetime(last_idx).tz_localize(IST)

    as_of_str = last_dt.isoformat()
    clean_interval = str(interval).lower().strip()
    is_intraday = any(x in clean_interval for x in ["m", "min", "h", "hour"])

    diff = now - last_dt
    if is_intraday:
        # Intraday data is stale if market is open and the last bar is older than 20 minutes
        is_stale = market_open and (diff > datetime.timedelta(minutes=20))
    else:
        # Daily data is stale if the last bar is older than 4 calendar days (tolerates weekends/holidays)
        is_stale = diff > datetime.timedelta(days=4)

    return {
        "as_of": as_of_str,
        "is_stale": bool(is_stale)
    }


def get_ist_week_bounds(now: datetime.datetime | None = None) -> tuple[datetime.datetime, datetime.datetime]:
    """
    Compute current weekly competition window in Asia/Kolkata (IST):
    Monday 00:00:00+05:30 through Sunday 23:59:59+05:30.
    """
    if now is None:
        now_ist = datetime.datetime.now(IST)
    elif now.tzinfo is None:
        now_ist = now.replace(tzinfo=IST)
    else:
        now_ist = now.astimezone(IST)

    start_ist = (now_ist - datetime.timedelta(days=now_ist.weekday())).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    end_ist = (start_ist + datetime.timedelta(days=6)).replace(
        hour=23, minute=59, second=59, microsecond=0
    )
    return start_ist, end_ist
