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
os.environ.setdefault("ALLOWED_ORIGINS", "http://localhost:5173,https://test.vercel.app")

from fastapi.testclient import TestClient
from main import app, get_user_id, get_user_db

MOCK_USER_ID = "848347a3-0d02-4da0-8aec-41bb01de0e9f"

@pytest.fixture
def mock_db():
    return MagicMock()

@pytest.fixture
def client(mock_db):
    app.dependency_overrides[get_user_id] = lambda: MOCK_USER_ID
    app.dependency_overrides[get_user_db] = lambda: mock_db
    # TestClient with raise_server_exceptions=False so 500 exceptions returned by middleware can be asserted
    test_client = TestClient(app, raise_server_exceptions=False)
    yield test_client
    app.dependency_overrides.clear()

def test_unhandled_exception_returns_500_with_cors_header(client):
    """
    Verifies that unhandled server exceptions caught by the HTTP middleware
    return 500 JSON with Access-Control-Allow-Origin preserved for allowed origins.
    """
    @app.get("/api/test-error-resilience")
    def trigger_runtime_error():
        raise RuntimeError("Simulated unhandled server crash")

    allowed_origin = "http://localhost:5173"
    response = client.get("/api/test-error-resilience", headers={"Origin": allowed_origin})

    assert response.status_code == 500
    data = response.json()
    assert data == {"detail": "Internal server error. Please try again."}
    # Check that CORS header is present and matches the allowed origin
    assert response.headers.get("access-control-allow-origin") == allowed_origin

def test_signal_route_degraded_fallback_returns_200(client):
    """
    Verifies that when train_and_predict_signal fails or raises an error,
    GET /api/stock/{ticker}/signal returns HTTP 200 with success: false and degraded HOLD signal.
    """
    with patch("main.train_and_predict_signal", side_effect=Exception("Simulated AI engine failure")):
        response = client.get("/api/stock/INFY.NS/signal")
        assert response.status_code == 200
        data = response.json()
        assert data["signal"] == "HOLD"
        assert data["confidence"] == 50.0
        assert data["success"] is False
        assert "Simulated AI engine failure" in data["error"]
        assert data["ticker"] == "INFY.NS"

def test_health_check_resilience_and_no_secret_leaks(client):
    """
    Verifies GET /api/health includes supabase_reachable, groq_configured, and allowed_origins,
    and contains no secret or sensitive key values.
    """
    with patch("main.supabase.table") as mock_table:
        mock_table.return_value.select.return_value.limit.return_value.execute.return_value = MagicMock()
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "StockSensei API"
        assert "supabase_reachable" in data
        assert "groq_configured" in data
        assert "allowed_origins" in data
        assert isinstance(data["allowed_origins"], list)

        # Ensure no secret strings or private credentials are in the response
        resp_text = response.text.lower()
        for forbidden in ["mock-service-key", "mock-groq-key", "secret", "password", "service_role"]:
            assert forbidden not in resp_text
