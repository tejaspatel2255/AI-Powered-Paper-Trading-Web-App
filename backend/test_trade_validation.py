import os
import sys
import unittest
from unittest.mock import MagicMock, patch
from dotenv import load_dotenv

load_dotenv()

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
import main
from main import app, rate_limiter, get_user_id, get_user_db

def create_mock_supabase():
    mock_sp = MagicMock()
    mock_builder = MagicMock()
    mock_builder.select.return_value = mock_builder
    mock_builder.insert.return_value = mock_builder
    mock_builder.update.return_value = mock_builder
    mock_builder.delete.return_value = mock_builder
    mock_builder.eq.return_value = mock_builder
    mock_builder.in_.return_value = mock_builder
    mock_builder.order.return_value = mock_builder
    mock_builder.execute.return_value = MagicMock(data=[{"id": "mock-id"}])
    mock_sp.table.return_value = mock_builder

    # Mock RPC for atomic execution
    mock_rpc_builder = MagicMock()
    mock_rpc_builder.execute.return_value = MagicMock(data={
        "trade_id": "mock-trade-id-123",
        "new_cash": 49000.0,
        "new_quantity": 1.0
    })
    mock_sp.rpc.return_value = mock_rpc_builder
    return mock_sp

class TestTradeValidationPipeline(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        rate_limiter.requests.clear()
        self.mock_user_id = "848347a3-0d02-4da0-8aec-41bb01de0e9f"
        self.mock_port_id = "11111111-1111-1111-1111-111111111111"
        self.mock_db = MagicMock()

        # Dependency overrides for FastAPI
        app.dependency_overrides[get_user_id] = lambda: self.mock_user_id
        app.dependency_overrides[get_user_db] = lambda: self.mock_db

        # Replace main.supabase with mock
        self.mock_supabase = create_mock_supabase()
        self.patcher = patch.object(main, "supabase", self.mock_supabase)
        self.patcher.start()

    def tearDown(self):
        self.patcher.stop()
        rate_limiter.requests.clear()
        app.dependency_overrides.clear()

    @patch("main.get_current_price")
    @patch("main.get_stock_ai_signal")
    def test_ai_only_challenge_buy_signal_allowed(self, mock_get_signal, mock_get_price):
        """1. BUY signal + AI-only challenge -> Allowed"""
        mock_get_price.return_value = 1000.0
        mock_get_signal.return_value = {"signal": "BUY", "confidence": 85.0}

        def table_router(table_name):
            t_mock = MagicMock()
            if table_name == "portfolios":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            elif table_name == "holdings":
                t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            elif table_name == "challenge_participants":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{
                    "challenge_id": "ch-ai-only",
                    "challenges": {
                        "id": "ch-ai-only",
                        "title": "AI Signals Only Challenge",
                        "challenge_type": "signal_restricted",
                        "target_tickers": [],
                        "is_active": True
                    }
                }])
            return t_mock

        self.mock_db.table.side_effect = table_router

        response = self.client.post("/api/trade", json={
            "ticker": "DIXON.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 200)
        self.assertIn("Executed BUY", response.json().get("message", ""))

    @patch("main.get_current_price")
    @patch("main.get_stock_ai_signal")
    def test_ai_only_challenge_hold_signal_blocked(self, mock_get_signal, mock_get_price):
        """2. HOLD/SELL signal + AI-only challenge -> Blocked with correct error message"""
        mock_get_price.return_value = 1000.0
        mock_get_signal.return_value = {"signal": "HOLD", "confidence": 55.0}

        def table_router(table_name):
            t_mock = MagicMock()
            if table_name == "portfolios":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            elif table_name == "holdings":
                t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            elif table_name == "challenge_participants":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{
                    "challenge_id": "ch-ai-only",
                    "challenges": {
                        "id": "ch-ai-only",
                        "title": "AI Signals Only Challenge",
                        "challenge_type": "signal_restricted",
                        "target_tickers": [],
                        "is_active": True
                    }
                }])
            return t_mock

        self.mock_db.table.side_effect = table_router

        response = self.client.post("/api/trade", json={
            "ticker": "DIXON.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 400)
        self.assertIn("only allows trading stocks with an AI BUY signal", response.json().get("detail", ""))
        self.assertEqual(response.headers.get("X-Debug-Rejected-By"), "challenge_signal_check")

    @patch("main.get_current_price")
    def test_off_sector_stock_sector_challenge_blocked(self, mock_get_price):
        """3. Off-sector stock + sector challenge -> Blocked with correct message"""
        mock_get_price.return_value = 1500.0

        def table_router(table_name):
            t_mock = MagicMock()
            if table_name == "portfolios":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            elif table_name == "holdings":
                t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            elif table_name == "challenge_participants":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{
                    "challenge_id": "ch-it-sprint",
                    "challenges": {
                        "id": "ch-it-sprint",
                        "title": "NIFTY IT Sprint",
                        "challenge_type": "sector_restricted",
                        "target_tickers": ["TCS.NS", "INFY.NS", "WIPRO.NS"],
                        "is_active": True
                    }
                }])
            return t_mock

        self.mock_db.table.side_effect = table_router

        response = self.client.post("/api/trade", json={
            "ticker": "VOLTAS.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 400)
        self.assertIn("is not allowed in active challenge 'NIFTY IT Sprint'", response.json().get("detail", ""))
        self.assertEqual(response.headers.get("X-Debug-Rejected-By"), "challenge_sector_check")

    @patch("main.get_current_price")
    def test_rapid_repeated_clicks_invalid_trade_consistent_error(self, mock_get_price):
        """4. Rapid repeated clicks on an invalid trade -> Consistent error every single attempt, never Rate Limit"""
        mock_get_price.return_value = 1500.0

        def table_router(table_name):
            t_mock = MagicMock()
            if table_name == "portfolios":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            elif table_name == "holdings":
                t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            elif table_name == "challenge_participants":
                t_mock.select().eq().execute.return_value = MagicMock(data=[{
                    "challenge_id": "ch-it-sprint",
                    "challenges": {
                        "id": "ch-it-sprint",
                        "title": "NIFTY IT Sprint",
                        "challenge_type": "sector_restricted",
                        "target_tickers": ["TCS.NS", "INFY.NS"],
                        "is_active": True
                    }
                }])
            return t_mock

        self.mock_db.table.side_effect = table_router

        # Repeat the trade request 10 times rapid fire
        responses = []
        for _ in range(10):
            res = self.client.post("/api/trade", json={
                "ticker": "VOLTAS.NS",
                "trade_type": "BUY",
                "quantity": 1.0
            }, headers={"Authorization": "Bearer mock-token"})
            responses.append(res)

        # Assert ALL 10 responses are 400 Bad Request with Challenge Error, and NONE are 429 Rate Limit Exceeded
        for idx, res in enumerate(responses):
            self.assertEqual(res.status_code, 400, f"Attempt {idx+1} failed with status {res.status_code}")
            self.assertIn("not allowed in active challenge 'NIFTY IT Sprint'", res.json().get("detail", ""))
            self.assertEqual(res.headers.get("X-Debug-Rejected-By"), "challenge_sector_check")

    @patch("main.get_current_price")
    def test_rapid_clicks_valid_trade_triggers_rate_limiter(self, mock_get_price):
        """5. Rapid repeated clicks on a valid trade -> Executes up to limit (20), then consistently returns 429 Rate Limit Exceeded"""
        mock_get_price.return_value = 100.0

        def table_router(table_name):
            t_mock = MagicMock()
            t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            t_mock.insert().execute.return_value = MagicMock(data=[{}])
            t_mock.update().eq().execute.return_value = MagicMock(data=[{}])
            return t_mock

        self.mock_db.table.side_effect = table_router

        responses = []
        for _ in range(22):
            res = self.client.post("/api/trade", json={
                "ticker": "RELIANCE.NS",
                "trade_type": "BUY",
                "quantity": 1.0
            }, headers={"Authorization": "Bearer mock-token"})
            responses.append(res)

        # First 20 attempts must succeed (200)
        for i in range(20):
            self.assertEqual(responses[i].status_code, 200, f"Attempt {i+1} should succeed with 200")

        # 21st and 22nd attempts must be rate limited (429)
        self.assertEqual(responses[20].status_code, 429)
        self.assertIn("Rate limit exceeded", responses[20].json().get("detail", ""))
        self.assertEqual(responses[20].headers.get("X-Debug-Rejected-By"), "rate_limiter")

        self.assertEqual(responses[21].status_code, 429)

    @patch("main.get_current_price")
    def test_no_active_challenge_valid_trades_succeed(self, mock_get_price):
        """6. No active challenge -> Valid trade succeeds"""
        mock_get_price.return_value = 500.0

        def table_router(table_name):
            t_mock = MagicMock()
            t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            t_mock.insert().execute.return_value = MagicMock(data=[{}])
            t_mock.update().eq().execute.return_value = MagicMock(data=[{}])
            return t_mock

        self.mock_db.table.side_effect = table_router

        response = self.client.post("/api/trade", json={
            "ticker": "RELIANCE.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 200)
        self.assertIn("Executed BUY", response.json().get("message", ""))

    @patch("main.get_current_price")
    def test_rpc_insufficient_cash_maps_to_400(self, mock_get_price):
        """7. RPC INSUFFICIENT_CASH exception maps to 400 with 'Insufficient virtual cash.'"""
        mock_get_price.return_value = 100.0

        def table_router(table_name):
            t_mock = MagicMock()
            t_mock.select().eq().execute.return_value = MagicMock(data=[{"id": self.mock_port_id, "cash": 50000.0}])
            t_mock.select().eq().eq().execute.return_value = MagicMock(data=[])
            return t_mock

        self.mock_db.table.side_effect = table_router

        # Simulate RPC failure with INSUFFICIENT_CASH
        mock_rpc_builder = MagicMock()
        mock_rpc_builder.execute.side_effect = Exception("ERROR: INSUFFICIENT_CASH (SQLSTATE P0001)")
        self.mock_supabase.rpc.return_value = mock_rpc_builder

        response = self.client.post("/api/trade", json={
            "ticker": "RELIANCE.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json().get("detail"), "Insufficient virtual cash.")
        self.assertEqual(response.headers.get("X-Debug-Rejected-By"), "cash_balance_check")

    @patch("main.get_current_price")
    def test_live_price_unavailable_returns_503(self, mock_get_price):
        """8. Live price unavailable (allow_fallback=False raises) -> Returns HTTP 503"""
        from fastapi import HTTPException
        mock_get_price.side_effect = HTTPException(status_code=400, detail="Unable to fetch market price")

        response = self.client.post("/api/trade", json={
            "ticker": "UNKNOWN.NS",
            "trade_type": "BUY",
            "quantity": 1.0
        }, headers={"Authorization": "Bearer mock-token"})

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json().get("detail"), "Live market price unavailable. Please try again shortly.")

    @patch("main.get_current_price")
    def test_websocket_prices_subscribe_and_receive_ticker_update(self, mock_get_price):
        """9. WebSocket /ws/prices connects, subscribes, and receives TICKER_UPDATE with delayed flag"""
        mock_get_price.return_value = 2500.50

        # Prime shared prices store in main for testing immediate sender response
        from datetime import datetime
        main._ws_shared_prices["TCS.NS"] = {
            "price": 2500.50,
            "prev": 2500.50,
            "timestamp": datetime.utcnow().isoformat()
        }

        import time
        import jwt as pyjwt
        ws_secret = "ws-test-secret-key-at-least-32-chars!"
        ws_token = pyjwt.encode(
            {"sub": self.mock_user_id, "aud": "authenticated", "exp": int(time.time()) + 3600},
            ws_secret,
            algorithm="HS256",
        )

        with patch.dict(os.environ, {"SUPABASE_JWT_SECRET": ws_secret}):
            with self.client.websocket_connect(f"/ws/prices?token={ws_token}") as websocket:
                websocket.send_json({"action": "subscribe", "tickers": ["TCS.NS"]})
                data = websocket.receive_json()

                self.assertEqual(data.get("type"), "TICKER_UPDATE")
                self.assertTrue(data.get("delayed"))
                self.assertIn("TCS.NS", data.get("data", {}))
                self.assertEqual(data["data"]["TCS.NS"]["price"], 2500.50)

if __name__ == "__main__":
    unittest.main()
