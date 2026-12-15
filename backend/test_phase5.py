import inspect
import os
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import main
import price_service
from main import app, get_user_db, get_user_id, rate_limiter


def test_migration_008_scale_tables_exists():
    """Requirement 1, 3, 7: 008_scale_tables.sql defines stock_signals, leaderboard_snapshots, copy_trade_log."""
    repo_root = Path(__file__).resolve().parent.parent
    mig_path = repo_root / "supabase" / "migrations" / "008_scale_tables.sql"
    assert mig_path.exists(), "Expected supabase/migrations/008_scale_tables.sql to exist"
    sql = mig_path.read_text(encoding="utf-8")
    assert "stock_signals" in sql
    assert "leaderboard_snapshots" in sql
    assert "copy_trade_log" in sql


def test_endpoints_never_train_ml_in_request():
    """Requirement 1: Request handlers must never call train_and_predict_signal."""
    for fn_name in ("get_stock_ai_signal", "get_screener", "get_watchlist"):
        src = inspect.getsource(getattr(main, fn_name))
        assert "train_and_predict_signal" not in src, (
            f"{fn_name} must read stock_signals instead of calling train_and_predict_signal"
        )


def test_signal_endpoint_reads_stock_signals_with_computed_at():
    """Requirement 1: /api/stock/{ticker}/signal reads stock_signals and includes computed_at."""
    mock_supa = MagicMock()
    mock_supa.table.return_value.select.return_value.eq.return_value.execute.return_value = MagicMock(
        data=[{
            "ticker": "RELIANCE.NS",
            "signal": "BUY",
            "confidence": 78.5,
            "validation_accuracy": 64.2,
            "model_note": "Precomputed by worker",
            "computed_at": "2026-12-15T10:00:00+05:30",
        }]
    )
    app.dependency_overrides[get_user_id] = lambda: "u-sig-1"
    rate_limiter.clear()
    main._cache.clear()
    try:
        client = TestClient(app)
        with patch("main.supabase", mock_supa):
            resp = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": "Bearer f"})
        assert resp.status_code == 200
        body = resp.json()
        assert body["signal"] == "BUY"
        assert body["computed_at"] == "2026-12-15T10:00:00+05:30"
    finally:
        app.dependency_overrides.clear()


def test_cache_is_bounded_ttl_cache():
    """Requirement 5: main._cache must be bounded (BoundedTTLCache) rather than an unbounded dict."""
    assert isinstance(main._cache, price_service.BoundedTTLCache)
    assert main._cache.maxsize <= 1000


def test_alert_worker_conditional_update_prevents_double_notifications():
    """Requirement 6: When two instances check the same alert, empty update_res skips duplicate notification."""
    mock_supa = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.update.return_value = t
        if name == "price_alerts":
            t.execute.return_value = MagicMock(
                data=[{
                    "id": "alert-1",
                    "user_id": "u1",
                    "ticker": "RELIANCE.NS",
                    "target_price": 2500.0,
                    "condition": "above",
                }]
            )
            # Simulate second instance losing the conditional UPDATE race (0 rows updated)
            t.update.return_value.eq.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
        return t

    mock_supa.table.side_effect = tbl
    with patch("main.supabase", mock_supa), \
         patch("main.price_service.get_quotes", return_value={"RELIANCE.NS": {"price": 2600.0, "is_stale": False}}):
        main.check_price_alerts()

    notif_calls = [c for c in mock_supa.table.call_args_list if c.args and c.args[0] == "notifications"]
    assert len(notif_calls) == 0, "Second worker instance must not insert duplicate notification when UPDATE matched 0 rows"


def test_copy_trading_proportional_scaling_and_log():
    """Requirement 7: Copy trading scales quantity proportionally and logs status to copy_trade_log."""
    import worker

    mock_supa = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.insert.return_value = t
        if name == "copy_trading":
            t.execute.return_value = MagicMock(data=[{"follower_id": "follower-1"}])
        elif name == "portfolios":
            # Follower has 500,000 cash (half of leader's 1,000,000 portfolio)
            t.execute.return_value = MagicMock(data=[{"id": "fp-1", "user_id": "follower-1", "cash": 500000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(data=[])
        else:
            t.execute.return_value = MagicMock(data=[{"id": "log-1"}])
        return t

    mock_supa.table.side_effect = tbl
    mock_supa.rpc.return_value.execute.return_value = MagicMock(data={"trade_id": "ct-1"})

    # Leader bought 10 shares @ 1000 = 10,000 out of 1,000,000 (1% of portfolio)
    # Follower with 500,000 portfolio -> 1% = 5,000 -> 5 shares
    worker.process_copy_trade_event(
        supabase_client=mock_supa,
        leader_id="leader-1",
        ticker="RELIANCE.NS",
        trade_type="BUY",
        leader_qty=10,
        leader_portfolio_value=1000000.0,
        price=1000.0,
    )

    mock_supa.rpc.assert_called_once_with(
        "execute_trade",
        {
            "p_user_id": "follower-1",
            "p_ticker": "RELIANCE.NS",
            "p_trade_type": "BUY",
            "p_quantity": 5,
            "p_price": 1000.0,
        },
    )
    log_calls = [c for c in mock_supa.table.call_args_list if c.args and c.args[0] == "copy_trade_log"]
    assert log_calls, "Expected copy trade status to be logged in copy_trade_log"


def test_leaderboard_supports_pagination_and_snapshots():
    """Requirement 3: /api/leaderboard accepts limit/offset and reads snapshots/RPC without full table scan."""
    mock_supa = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.order.return_value = t
        t.range.return_value = t
        if name == "leaderboard_snapshots":
            t.execute.return_value = MagicMock(
                data=[{
                    "user_id": "u1",
                    "username": "trader1",
                    "allows_copy": True,
                    "cash": 900000.0,
                    "holdings_value": 150000.0,
                    "portfolio_value": 1050000.0,
                    "total_return_percent": 5.0,
                    "followers_count": 2,
                    "is_stale": False,
                    "valuation_unavailable": False,
                    "rank": 1,
                    "computed_at": "2026-12-15T10:00:00+05:30",
                }]
            )
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_supa.table.side_effect = tbl
    main._cache.clear()
    client = TestClient(app)
    with patch("main.supabase", mock_supa):
        resp = client.get("/api/leaderboard?limit=10&offset=0")
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) == 1
    assert rows[0]["username"] == "trader1"
    assert rows[0]["rank"] == 1
