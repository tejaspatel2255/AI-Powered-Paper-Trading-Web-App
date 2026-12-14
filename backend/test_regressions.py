import asyncio
import os
import re
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import main
from main import app, get_user_db, get_user_id, rate_limiter

pytestmark = pytest.mark.regression


def _make_mock_db():
    mock_db = MagicMock()
    mock_builder = MagicMock()
    mock_builder.select.return_value = mock_builder
    mock_builder.insert.return_value = mock_builder
    mock_builder.update.return_value = mock_builder
    mock_builder.delete.return_value = mock_builder
    mock_builder.eq.return_value = mock_builder
    mock_builder.in_.return_value = mock_builder
    mock_builder.order.return_value = mock_builder
    mock_builder.limit.return_value = mock_builder
    mock_builder.execute.return_value = MagicMock(
        data=[{
            "id": "11111111-1111-1111-1111-111111111111",
            "user_id": "848347a3-0d02-4da0-8aec-41bb01de0e9f",
            "cash": 1000000.0,
            "cash_balance": 1000000.0,
            "ticker": "RELIANCE.NS",
            "quantity": 10,
            "avg_buy_price": 2500.0,
        }]
    )
    mock_db.table.return_value = mock_builder

    mock_rpc = MagicMock()
    mock_rpc.execute.return_value = MagicMock(
        data={"trade_id": "mock-trade-1", "new_cash": 1025000.0, "new_quantity": 0}
    )
    mock_db.rpc.return_value = mock_rpc
    return mock_db


def _setup_auth_overrides(mock_db):
    app.dependency_overrides[get_user_id] = lambda: "848347a3-0d02-4da0-8aec-41bb01de0e9f"
    app.dependency_overrides[get_user_db] = lambda: mock_db


def _clear_overrides():
    app.dependency_overrides.clear()


def test_exit_trade_endpoint_exists():
    """Bug 1: exit_trade() in main.py has no @app.post('/api/trade/exit') decorator."""
    mock_db = _make_mock_db()
    _setup_auth_overrides(mock_db)
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        with patch("main.get_current_price", return_value=2550.0):
            resp = client.post(
                "/api/trade/exit",
                json={"ticker": "RELIANCE.NS", "quantity": 5},
                headers={"Authorization": "Bearer fake-token"},
            )
        assert resp.status_code != 404, f"Expected /api/trade/exit to be routed, got 404: {resp.text}"
    finally:
        _clear_overrides()


def test_price_stream_worker_populates_shared_prices():
    """Bug 2: _price_stream_worker calls get_current_price(ticker, allow_fallback=False) which raises TypeError."""
    main._ws_subscribers.clear()
    main._ws_shared_prices.clear()
    fake_ws = MagicMock()
    main._ws_subscribers[fake_ws] = {"RELIANCE.NS"}

    def strict_get_current_price(ticker: str) -> float:
        return 2500.0

    async def run_one_iteration():
        with patch("main.get_current_price", side_effect=strict_get_current_price), \
             patch("main.asyncio.sleep", side_effect=asyncio.CancelledError):
            await main._price_stream_worker()

    try:
        asyncio.run(run_one_iteration())
        assert "RELIANCE.NS" in main._ws_shared_prices, (
            "_ws_shared_prices was not populated by _price_stream_worker"
        )
    finally:
        main._ws_subscribers.clear()
        main._ws_shared_prices.clear()


def test_profiles_selected_columns_exist_in_schema():
    """Bug 3: main.py selects profiles.full_name which does not exist in supabase/migrations/."""
    repo_root = Path(__file__).resolve().parent.parent
    migrations_dir = repo_root / "supabase" / "migrations"
    schema_sql = "\n".join(
        p.read_text(encoding="utf-8") for p in sorted(migrations_dir.glob("*.sql"))
    )

    # Extract columns defined on public.profiles
    m = re.search(r"CREATE TABLE IF NOT EXISTS public\.profiles\s*\((.*?)\);", schema_sql, re.S)
    assert m, "Could not find public.profiles table in migrations"
    col_lines = m.group(1).splitlines()
    schema_cols = set()
    for line in col_lines:
        line = line.strip()
        if not line or line.startswith("--") or line.upper().startswith(("PRIMARY", "UNIQUE", "CONSTRAINT")):
            continue
        col_name = line.split()[0].strip('"')
        schema_cols.add(col_name)

    main_src = (repo_root / "backend" / "main.py").read_text(encoding="utf-8")
    selects = re.findall(r'table\(["\']profiles["\']\)\.select\(["\']([^"\']+)["\']\)', main_src)
    assert selects, "Expected at least one profiles.select() in main.py"

    missing = []
    for sel in selects:
        for col in [c.strip() for c in sel.split(",")]:
            if col != "*" and col not in schema_cols:
                missing.append(col)

    assert not missing, f"Columns selected from profiles missing in schema: {sorted(set(missing))}"


def test_normal_sell_writes_to_exited_trades():
    """Bug 4: A normal full SELL via /api/trade never writes to exited_trades."""
    mock_db = _make_mock_db()
    _setup_auth_overrides(mock_db)
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        with patch("main.get_current_price", return_value=2600.0):
            resp = client.post(
                "/api/trade",
                json={
                    "ticker": "RELIANCE.NS",
                    "trade_type": "SELL",
                    "quantity": 10,
                    "portfolio_id": "11111111-1111-1111-1111-111111111111",
                },
                headers={"Authorization": "Bearer fake-token"},
            )
        assert resp.status_code == 200, f"SELL failed: {resp.status_code} {resp.text}"
        exited_calls = [
            c for c in mock_db.table.call_args_list if c.args and c.args[0] == "exited_trades"
        ]
        assert exited_calls, "Expected /api/trade SELL to write a row to exited_trades"
    finally:
        _clear_overrides()


def test_screener_returns_unavailable_when_yfinance_fails():
    """Bug 5: get_screener returns hard-coded fake rows when yfinance fails."""
    mock_db = _make_mock_db()
    _setup_auth_overrides(mock_db)
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        with patch("main.yf.download", side_effect=RuntimeError("yfinance down")), \
             patch("main.yf.Ticker", side_effect=RuntimeError("yfinance down")):
            resp = client.get("/api/screener", headers={"Authorization": "Bearer fake-token"})
        assert resp.status_code == 200
        body = resp.json()
        # Should indicate unavailable rather than returning fake stock rows
        if isinstance(body, list):
            assert len(body) == 0, f"Expected empty/unavailable state, got fake rows: {body[:2]}"
        else:
            assert body.get("available") is False or body.get("stocks") == [], (
                f"Expected explicit unavailable state, got: {body}"
            )
    finally:
        _clear_overrides()


def test_non_indian_ticker_rejected_with_400():
    """Bug 6: normalize_ticker('AAPL') returns 'AAPL' (USD stock treated as INR)."""
    mock_db = _make_mock_db()
    _setup_auth_overrides(mock_db)
    rate_limiter.requests.clear()
    try:
        client = TestClient(app)
        with patch("main.get_current_price", return_value=220.0):
            resp = client.post(
                "/api/trade",
                json={
                    "ticker": "AAPL",
                    "trade_type": "BUY",
                    "quantity": 1,
                    "portfolio_id": "11111111-1111-1111-1111-111111111111",
                },
                headers={"Authorization": "Bearer fake-token"},
            )
        assert resp.status_code == 400, (
            f"Expected HTTP 400 for non-NSE/BSE ticker 'AAPL', got {resp.status_code}: {resp.text}"
        )
    finally:
        _clear_overrides()
