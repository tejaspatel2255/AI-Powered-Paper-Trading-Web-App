import os
import sys
import pytest
from unittest.mock import MagicMock, patch

# Ensure backend directory is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Provide mock environment before main imports database
os.environ.setdefault("SUPABASE_URL", "https://mock.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "mock-service-key")
os.environ.setdefault("GROQ_API_KEY", "mock-groq-key")

from fastapi.testclient import TestClient
from main import app, get_user_id, get_user_db

MOCK_USER_ID = "848347a3-0d02-4da0-8aec-41bb01de0e9f"

@pytest.fixture
def mock_db():
    db = MagicMock()
    return db

@pytest.fixture
def client(mock_db):
    app.dependency_overrides[get_user_id] = lambda: MOCK_USER_ID
    app.dependency_overrides[get_user_db] = lambda: mock_db
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()

def test_get_watchlist_endpoint(client, mock_db):
    """Verifies GET /api/watchlist returns user's watchlist items with price fallback."""
    mock_execute = MagicMock()
    mock_execute.data = [
        {"id": "w1", "user_id": MOCK_USER_ID, "ticker": "TCS.NS", "added_at": "2026-01-01T00:00:00Z"}
    ]
    mock_db.table.return_value.select.return_value.eq.return_value.execute.return_value = mock_execute

    with patch("main.yf.download", side_effect=Exception("Offline download fallback")):
        response = client.get("/api/watchlist")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 1
        assert data[0]["ticker"] == "TCS.NS"

def test_get_portfolio_analytics_endpoint(client, mock_db):
    """Verifies GET /api/analytics returns calculated performance metrics."""
    mock_portfolio = MagicMock()
    mock_portfolio.data = [{"id": "p1", "user_id": MOCK_USER_ID, "cash": 950000.0}]

    mock_holdings = MagicMock()
    mock_holdings.data = [
        {"id": "h1", "portfolio_id": "p1", "ticker": "INFY.NS", "quantity": 10, "avg_buy_price": 1400.0}
    ]

    mock_trades = MagicMock()
    mock_trades.data = []

    mock_exited = MagicMock()
    mock_exited.data = [
        {"id": "e1", "user_id": MOCK_USER_ID, "profit_loss": 5000.0, "return_percent": 5.0}
    ]

    def mock_table(name):
        tbl = MagicMock()
        if name == "portfolios":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_portfolio
        elif name == "holdings":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_holdings
        elif name == "trades":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_trades
        elif name == "exited_trades":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_exited
        return tbl

    mock_db.table.side_effect = mock_table

    with patch("main.yf.download", side_effect=Exception("Offline")):
        with patch("main.get_current_price", return_value=1450.0):
            response = client.get("/api/analytics")
            assert response.status_code == 200
            data = response.json()
            # Assert on actual response keys returned by /api/analytics
            assert "sector_allocation" in data
            assert "top_gainers_losers" in data
            assert "portfolio_value_over_time" in data
            assert "trading_stats" in data

def test_audit_price_lookup_failure_resilience(client, mock_db):
    """
    Phase 1 Audit Fix Verification:
    Tests that if yfinance price lookup fails during portfolio audit,
    it falls back to avg_prices instead of raising NameError (undefined 'h').
    """
    mock_portfolio = MagicMock()
    mock_portfolio.data = [{"id": "p1", "user_id": MOCK_USER_ID, "cash": 500000.0}]
    
    mock_holdings = MagicMock()
    mock_holdings.data = [
        {"id": "h1", "portfolio_id": "p1", "ticker": "RELIANCE.NS", "quantity": 50, "avg_buy_price": 2500.0}
    ]

    def mock_table(name):
        tbl = MagicMock()
        if name == "portfolios":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_portfolio
        elif name == "holdings":
            tbl.select.return_value.eq.return_value.execute.return_value = mock_holdings
        return tbl

    mock_db.table.side_effect = mock_table

    with patch("main.yf.download", side_effect=Exception("Simulated offline audit exception")):
        response = client.post("/api/portfolio/audit")
        assert response.status_code == 200
        data = response.json()
        assert "diversification_score" in data
        assert "health_rating" in data
        assert "actionable_recommendations" in data
