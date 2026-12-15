import os
import sys
from datetime import datetime
from unittest.mock import MagicMock, patch

import pandas as pd
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import main
import market_data
import price_service
from main import app, get_user_db, get_user_id, rate_limiter


@pytest.fixture(autouse=True)
def _clear_price_cache():
    price_service.clear_cache()
    price_service._default_service._last_known.clear()
    main._cache.clear()
    main._cache_time.clear()
    yield
    price_service.clear_cache()
    price_service._default_service._last_known.clear()
    main._cache.clear()
    main._cache_time.clear()


def _make_mock_db(holdings=None):
    mock_db = MagicMock()
    holdings_data = holdings if holdings is not None else [
        {
            "id": "h1",
            "portfolio_id": "p1",
            "ticker": "RELIANCE.NS",
            "quantity": 10,
            "avg_buy_price": 2500.0,
        }
    ]

    def table_router(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.in_.return_value = t
        t.order.return_value = t
        if name == "portfolios":
            t.execute.return_value = MagicMock(
                data=[{"id": "p1", "user_id": "u1", "cash": 500000.0}]
            )
        elif name == "holdings":
            t.execute.return_value = MagicMock(data=holdings_data)
        elif name == "watchlist":
            t.execute.return_value = MagicMock(
                data=[{"ticker": "RELIANCE.NS", "company_name": "Reliance", "added_at": "2026-01-01"}]
            )
        elif name == "profiles":
            t.execute.return_value = MagicMock(data=[{"id": "u1", "username": "trader1"}])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_db.table.side_effect = table_router
    mock_rpc = MagicMock()
    mock_rpc.execute.return_value = MagicMock(
        data={"trade_id": "t1", "new_cash": 495000.0, "new_quantity": 11}
    )
    mock_db.rpc.return_value = mock_rpc
    return mock_db


def test_price_service_module_and_interface_exist():
    """Requirement 1: backend/price_service.py must exist with get_quote, get_quotes, PriceProvider."""
    import price_service

    assert hasattr(price_service, "get_quote")
    assert hasattr(price_service, "get_quotes")
    assert hasattr(price_service, "PriceProvider")
    assert hasattr(price_service, "YFinancePriceProvider")


def test_portfolio_provider_failure_no_avg_buy_fallback():
    """Requirement 3: Portfolio must return currentPrice=None, priceAvailable=False, partial=True when provider fails."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        with patch("main.yf.download", side_effect=RuntimeError("provider down")), \
             patch("main.yf.Ticker", side_effect=RuntimeError("provider down")), \
             patch("main.market_data.fetch_history", side_effect=RuntimeError("provider down")):
            resp = client.get("/api/portfolio", headers={"Authorization": "Bearer fake"})
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("partial") is True
        h = data["holdings"][0]
        assert h["currentPrice"] is None
        assert h["priceAvailable"] is False
    finally:
        app.dependency_overrides.clear()


def test_watchlist_provider_failure_returns_null_price():
    """Requirement 3: Watchlist must return current_price=None (not 0.0) when price unavailable."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        with patch("main.yf.download", side_effect=RuntimeError("provider down")), \
             patch("main.yf.Ticker", side_effect=RuntimeError("provider down")), \
             patch("main.market_data.fetch_history", side_effect=RuntimeError("provider down")):
            resp = client.get("/api/watchlist", headers={"Authorization": "Bearer fake"})
        assert resp.status_code == 200
        items = resp.json()
        assert len(items) == 1
        assert items[0]["current_price"] is None
        assert items[0].get("price_available") is False
    finally:
        app.dependency_overrides.clear()


def test_unknown_symbol_returns_404_not_503():
    """Requirement 5: Unknown valid-format NSE symbol with no data returns 404 (not 503)."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        empty_df = pd.DataFrame()
        mock_t = MagicMock()
        mock_t.fast_info = {}
        mock_t.info = {}
        with patch.dict(os.environ, {"ALLOW_OFFHOURS_TRADING": "true"}), \
             patch("main.market_data.fetch_history", return_value=empty_df), \
             patch("main.yf.Ticker", return_value=mock_t):
            resp = client.post(
                "/api/trade",
                json={"ticker": "ZZZZZZ999.NS", "trade_type": "BUY", "quantity": 1},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code == 404, f"Expected 404 for unknown symbol, got {resp.status_code}: {resp.text}"
    finally:
        app.dependency_overrides.clear()


def test_closed_market_rejects_trade_unless_allowed():
    """Requirement 6: Trade rejected when market is closed unless ALLOW_OFFHOURS_TRADING=true."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        closed_status = {"open": False, "session": "closed", "now_ist": "2026-11-02T18:00:00+05:30"}
        with patch.dict(os.environ, {"ALLOW_OFFHOURS_TRADING": "false"}), \
             patch("main.market_data.get_market_status", return_value=closed_status):
            resp = client.post(
                "/api/trade",
                json={"ticker": "RELIANCE.NS", "trade_type": "BUY", "quantity": 1},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code == 400, f"Expected 400 on closed market, got {resp.status_code}: {resp.text}"
    finally:
        app.dependency_overrides.clear()


def test_holiday_list_marks_market_closed():
    """Requirement 6: NSE holiday in nse_holidays.json marks market_status open=False, session='holiday'."""
    # Republic Day 2026-01-26 11:00 AM IST (Monday)
    hol_dt = datetime(2026, 1, 26, 11, 0, 0, tzinfo=market_data.IST)
    st = market_data.get_market_status(hol_dt)
    assert st["open"] is False
    assert st["session"] == "holiday"


def test_stale_price_rejected_on_trade():
    """Requirement 6: Reject trade when price quote has is_stale=True."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        open_status = {"open": True, "session": "open", "now_ist": "2026-11-02T11:00:00+05:30"}
        stale_quote = {
            "price": 2500.0,
            "as_of": "2026-10-01T15:30:00+05:30",
            "source": "yfinance",
            "is_stale": True,
            "market_status": "open",
        }
        with patch.dict(os.environ, {"ALLOW_OFFHOURS_TRADING": "false"}), \
             patch("main.market_data.get_market_status", return_value=open_status), \
             patch("price_service.get_quote", return_value=stale_quote):
            resp = client.post(
                "/api/trade",
                json={"ticker": "RELIANCE.NS", "trade_type": "BUY", "quantity": 1},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code == 503, f"Expected 503 on stale price, got {resp.status_code}: {resp.text}"
    finally:
        app.dependency_overrides.clear()


def test_fractional_quantity_rejected():
    """Requirement 6: Quantity must be a positive integer (whole shares)."""
    mock_db = _make_mock_db()
    app.dependency_overrides[get_user_id] = lambda: "u1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        with patch.dict(os.environ, {"ALLOW_OFFHOURS_TRADING": "true"}):
            resp = client.post(
                "/api/trade",
                json={"ticker": "RELIANCE.NS", "trade_type": "BUY", "quantity": 1.5},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code in (400, 422), (
            f"Expected 400/422 for fractional quantity 1.5, got {resp.status_code}: {resp.text}"
        )
    finally:
        app.dependency_overrides.clear()


def test_leaderboard_valuation_unavailable_never_zero():
    """Requirement 3: Leaderboard marks valuation_unavailable=True when prices fail and no last_known exists."""
    mock_supa = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        if name == "profiles":
            t.execute.return_value = MagicMock(data=[{"id": "u1", "username": "trader1"}])
        elif name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p1", "user_id": "u1", "cash": 500000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(data=[{"portfolio_id": "p1", "ticker": "RELIANCE.NS", "quantity": 10}])
        elif name == "copy_trading":
            t.execute.return_value = MagicMock(data=[])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_supa.table.side_effect = tbl
    client = TestClient(app)
    with patch("main.supabase", mock_supa), \
         patch("main.yf.download", side_effect=RuntimeError("provider down")):
        resp = client.get("/api/leaderboard")
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) == 1
    assert rows[0]["valuation_unavailable"] is True
    assert rows[0]["is_stale"] is True
    assert rows[0]["portfolioValue"] is None
    assert rows[0]["holdingsValue"] is None


def test_bounded_ttl_cache_and_provider_interface():
    """Requirement 1: BoundedTTLCache enforces maxsize and PriceService supports custom providers."""
    cache = price_service.BoundedTTLCache(maxsize=2)
    cache.set("A", {"price": 1.0}, ttl=60)
    cache.set("B", {"price": 2.0}, ttl=60)
    cache.set("C", {"price": 3.0}, ttl=60)
    assert cache.get("A") is None
    assert cache.get("B")["price"] == 2.0
    assert cache.get("C")["price"] == 3.0

    class CustomProvider(price_service.PriceProvider):
        name = "licensed_mock"

        def fetch_quote(self, ticker, market_status):
            return {
                "price": 1234.5,
                "as_of": "2026-11-02T11:00:00+05:30",
                "source": self.name,
                "is_stale": False,
                "market_status": "open",
            }

        def fetch_quotes(self, tickers, market_status):
            return {t: self.fetch_quote(t, market_status) for t in tickers}

    svc = price_service.PriceService(provider=CustomProvider(), maxsize=10)
    q = svc.get_quote("TCS.NS")
    assert q["source"] == "licensed_mock"
    assert q["price"] == 1234.5
