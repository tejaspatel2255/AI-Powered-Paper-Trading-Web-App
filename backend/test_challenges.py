import os
import sys
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch
from dotenv import load_dotenv

load_dotenv()

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
import main
from main import app, rate_limiter, get_user_id, get_user_db, seed_challenges


def test_expired_challenge_does_not_block_buy():
    """A. Expired challenge (end_date in the past) must NOT block a BUY trade."""
    rate_limiter.requests.clear()
    user_id = "test-user-exp-1"
    port_id = "port-exp-1"

    app.dependency_overrides[get_user_id] = lambda: user_id
    mock_db = MagicMock()
    app.dependency_overrides[get_user_db] = lambda: mock_db

    # Past end_date
    expired_end = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()

    def table_router(table_name):
        t = MagicMock()
        if table_name == "portfolios":
            t.select().eq().execute.return_value = MagicMock(data=[{"id": port_id, "cash": 50000.0}])
        elif table_name == "holdings":
            t.select().eq().eq().execute.return_value = MagicMock(data=[])
        elif table_name == "challenge_participants":
            t.select().eq().execute.return_value = MagicMock(data=[{
                "challenge_id": "ch-expired-it",
                "challenges": {
                    "id": "ch-expired-it",
                    "title": "NIFTY IT Sprint",
                    "challenge_type": "sector_restricted",
                    "target_tickers": ["TCS.NS", "INFY.NS"],
                    "is_active": True,
                    "end_date": expired_end
                }
            }])
        return t

    mock_db.table.side_effect = table_router

    mock_supabase = MagicMock()
    mock_rpc_builder = MagicMock()
    mock_rpc_builder.execute.return_value = MagicMock(data={
        "trade_id": "trade-exp-ok",
        "new_cash": 49000.0,
        "new_quantity": 1.0
    })
    mock_supabase.rpc.return_value = mock_rpc_builder

    client = TestClient(app)
    with patch("main.get_current_price", return_value=1000.0):
        with patch.object(main, "supabase", mock_supabase):
            # Trading RELIANCE.NS which is NOT in IT sprint, but the challenge is expired!
            res = client.post("/api/trade", json={
                "ticker": "RELIANCE.NS",
                "trade_type": "BUY",
                "quantity": 1.0
            }, headers={"Authorization": "Bearer dummy"})

            assert res.status_code == 200
            assert "Executed BUY" in res.json().get("message", "")

    app.dependency_overrides.clear()


def test_active_challenge_blocks_invalid_buy():
    """A. Active challenge (is_active=True and end_date in future) DOES block disallowed BUY."""
    rate_limiter.requests.clear()
    user_id = "test-user-act-1"
    port_id = "port-act-1"

    app.dependency_overrides[get_user_id] = lambda: user_id
    mock_db = MagicMock()
    app.dependency_overrides[get_user_db] = lambda: mock_db

    future_end = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()

    def table_router(table_name):
        t = MagicMock()
        if table_name == "portfolios":
            t.select().eq().execute.return_value = MagicMock(data=[{"id": port_id, "cash": 50000.0}])
        elif table_name == "holdings":
            t.select().eq().eq().execute.return_value = MagicMock(data=[])
        elif table_name == "challenge_participants":
            t.select().eq().execute.return_value = MagicMock(data=[{
                "challenge_id": "ch-active-it",
                "challenges": {
                    "id": "ch-active-it",
                    "title": "NIFTY IT Sprint",
                    "challenge_type": "sector_restricted",
                    "target_tickers": ["TCS.NS", "INFY.NS"],
                    "is_active": True,
                    "end_date": future_end
                }
            }])
        return t

    mock_db.table.side_effect = table_router

    client = TestClient(app)
    with patch("main.get_current_price", return_value=1000.0):
        # Trading RELIANCE.NS which is NOT allowed in active IT sprint
        res = client.post("/api/trade", json={
            "ticker": "RELIANCE.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer dummy"})

        assert res.status_code == 400
        assert "Trade blocked" in res.json().get("detail", "")
        assert res.headers.get("X-Debug-Rejected-By") == "challenge_sector_check"

    app.dependency_overrides.clear()


def test_seed_challenges_is_noop_when_current_challenge_exists():
    """B. seed_challenges is a no-op when an active, non-expired challenge exists for current week."""
    mock_supabase = MagicMock()
    future_end = (datetime.now(timezone.utc) + timedelta(days=4)).isoformat()

    t_mock = MagicMock()
    # Return existing active challenge
    t_mock.select().eq().gte().execute.return_value = MagicMock(data=[{
        "id": "existing-ch-1",
        "end_date": future_end,
        "is_active": True
    }])
    mock_supabase.table.return_value = t_mock

    with patch.object(main, "supabase", mock_supabase):
        seed_challenges()
        # insert must NOT be called
        t_mock.insert.assert_not_called()
