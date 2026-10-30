import time
import jwt
import pytest
from fastapi.testclient import TestClient

from main import app

TEST_SECRET = "test-secret-key-for-unit-testing-32-chars-long!"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_SECRET)
    return TestClient(app)


def make_token(payload: dict, secret: str = TEST_SECRET, algorithm: str = "HS256", headers: dict = None):
    return jwt.encode(payload, secret, algorithm=algorithm, headers=headers)


def test_forged_hs256_token_wrong_secret(client):
    payload = {
        "sub": "user-123",
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
        "email": "user@example.com",
        "role": "authenticated"
    }
    forged_token = make_token(payload, secret="wrong-secret-key-1234567890123456")
    response = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": f"Bearer {forged_token}"})
    assert response.status_code == 401
    assert "Invalid authorization token." in response.json()["detail"]


def test_token_with_alg_none(client):
    payload = {
        "sub": "user-123",
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
        "email": "user@example.com",
        "role": "authenticated"
    }
    # Create unverified none alg token
    token = jwt.encode(payload, key="", algorithm="none")
    response = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401
    assert "Invalid authorization token." in response.json()["detail"]


def test_expired_token(client):
    payload = {
        "sub": "user-123",
        "aud": "authenticated",
        "exp": int(time.time()) - 60,
        "email": "user@example.com",
        "role": "authenticated"
    }
    expired_token = make_token(payload, secret=TEST_SECRET)
    response = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": f"Bearer {expired_token}"})
    assert response.status_code == 401
    assert response.json()["detail"] == "Token session has expired. Please log in again."


def test_valid_hs256_token_accepted(client):
    payload = {
        "sub": "user-valid-123",
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
        "email": "valid@example.com",
        "role": "authenticated"
    }
    valid_token = make_token(payload, secret=TEST_SECRET)
    response = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": f"Bearer {valid_token}"})
    # Must pass authentication (status code not 401)
    assert response.status_code != 401


def test_protected_routes_return_401_without_token(client):
    # Route 1: GET /api/stock/{ticker}/signal
    res1 = client.get("/api/stock/RELIANCE.NS/signal")
    assert res1.status_code == 401

    # Route 2: GET /api/signal/explain/{ticker}
    res2 = client.get("/api/signal/explain/RELIANCE.NS")
    assert res2.status_code == 401
