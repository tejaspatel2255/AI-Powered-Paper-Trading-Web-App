import os
import sys
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ai_client
import ai_engine
import main
from main import app, get_user_db, get_user_id, rate_limiter


def _make_ohlcv(n=140, mode="sine"):
    dates = pd.date_range("2025-01-01", periods=n, freq="B")
    if mode == "linear_up":
        # Smooth exponential/linear climb so EMA12 > EMA26 continuously after warmup (no crossover in last 5 bars)
        prices = 100.0 * np.exp(np.linspace(0.0, 0.35, n))
    elif mode == "sine":
        prices = 100.0 + np.sin(np.linspace(0, 12, n)) * 10.0
    else:
        rng = np.random.default_rng(7)
        prices = 100.0 + np.cumsum(rng.normal(0, 1.5, n))
    return pd.DataFrame(
        {
            "Open": prices,
            "High": prices + 1.0,
            "Low": prices - 1.0,
            "Close": prices,
            "Volume": 100000,
        },
        index=dates,
    )


def test_ai_engine_uses_fetch_history_and_walk_forward_fields():
    """Req 1 & 5: Uses market_data.fetch_history (auto_adjust=False), reports walk-forward metrics & disclaimer."""
    df = _make_ohlcv(150, mode="sine")
    with patch("market_data.fetch_history", return_value=df) as mock_hist:
        res = ai_engine.train_and_predict_signal("RELIANCE.NS")
    mock_hist.assert_called_once()
    assert res["success"] is True
    assert "model_probability" in res
    assert "confidence" in res
    assert res["confidence"] == res["model_probability"]
    assert "validation_accuracy" in res
    assert "majority_baseline" in res
    assert "validation_samples" in res
    assert res["validation_samples"] > 0
    assert "disclaimer" in res
    assert "Not investment advice" in res["disclaimer"]


def test_ai_engine_below_baseline_forces_hold_and_low_confidence():
    """Req 1: When walk-forward accuracy does not beat majority baseline, signal must be HOLD + low_confidence=True."""
    df = _make_ohlcv(150, mode="sine")

    # Force a RandomForest model that always predicts class 0 while validation data is mostly class 1
    fake_rf = MagicMock()
    fake_rf.fit.return_value = None
    fake_rf.predict.side_effect = lambda X: np.zeros(len(X), dtype=int)
    fake_rf.predict_proba.return_value = np.array([[0.1, 0.8, 0.1]])
    fake_rf.classes_ = np.array([0, 1, 2])

    with patch("market_data.fetch_history", return_value=df), \
         patch("ai_engine.RandomForestClassifier", return_value=fake_rf), \
         patch("ai_engine.CalibratedClassifierCV", side_effect=ValueError("skip cal")):
        res = ai_engine.train_and_predict_signal("INFY.NS")

    assert res["signal"] == "HOLD"
    assert res.get("low_confidence") is True
    assert "baseline" in res["model_note"].lower()


def test_signal_explain_macd_no_false_crossover_claim():
    """Req 2 & 5: Do not claim 'crossover' when MACD did not cross signal line in the last 5 bars."""
    df = _make_ohlcv(100, mode="linear_up")
    rate_limiter.clear()
    main._cache.clear()
    app.dependency_overrides[get_user_id] = lambda: "u-exp-1"
    try:
        client = TestClient(app)
        with patch("market_data.fetch_history", return_value=df), \
             patch("main.generate_signal", return_value={"signal": "BUY", "confidence": 65.0, "model_probability": 65.0}), \
             patch("ai_client.get_client", side_effect=ai_client.AINotConfigured()):
            resp = client.get("/api/signal/explain/RELIANCE.NS", headers={"Authorization": "Bearer f"})
        assert resp.status_code == 200
        body = resp.json()
        assert "disclaimer" in body
        macd_ind = next(i for i in body["indicators"] if i["name"] == "MACD")
        assert "crossover" not in macd_ind["label"].lower()
        assert "no recent crossover" in macd_ind["interpretation"].lower()
    finally:
        app.dependency_overrides.clear()


def test_groq_failures_return_honest_errors_not_canned_advice():
    """Req 3 & 5: Groq failures/timeouts return honest unavailability (no canned financial advice) + disclaimers."""
    rate_limiter.clear()
    main._cache.clear()
    mock_db = MagicMock()

    def db_tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        if name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p1", "cash": 500000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(
                data=[{"ticker": "RELIANCE.NS", "quantity": 10, "avg_buy_price": 2500.0}]
            )
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_db.table.side_effect = db_tbl
    failing_groq = MagicMock()
    failing_groq.chat.completions.create.side_effect = TimeoutError("Groq timed out")

    app.dependency_overrides[get_user_id] = lambda: "u-groq-fail"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        # 1. Chat assistant must fail explicitly (504 on timeout) when Groq errors, never return canned crossover advice
        with patch("ai_client.get_client", return_value=failing_groq):
            chat_resp = client.post(
                "/api/chat/assistant",
                json={"message": "Analyze RELIANCE.NS", "ticker_context": "RELIANCE.NS"},
                headers={"Authorization": "Bearer f"},
            )
        assert chat_resp.status_code == 504
        assert chat_resp.json()["error_code"] == "ai_timeout"

        # 2. Portfolio audit must mark ai_available=False and not return canned Diversify advice
        with patch("ai_client.get_client", return_value=failing_groq), \
             patch("main.price_service.get_quotes", return_value={"RELIANCE.NS": {"price": 2600.0, "is_stale": False}}):
            audit_resp = client.post("/api/portfolio/audit", headers={"Authorization": "Bearer f"})
        assert audit_resp.status_code == 200
        audit_body = audit_resp.json()
        assert audit_body["ai_available"] is False
        assert audit_body["actionable_recommendations"] == []
        assert "Not investment advice" in audit_body["disclaimer"]

        # 3. Signal explain must mark ai_summary_available=False when Groq fails
        df = _make_ohlcv(100, mode="linear_up")
        with patch("market_data.fetch_history", return_value=df), \
             patch("main.generate_signal", return_value={"signal": "HOLD", "confidence": 50.0}), \
             patch("ai_client.get_client", return_value=failing_groq):
            exp_resp = client.get("/api/signal/explain/RELIANCE.NS", headers={"Authorization": "Bearer f"})
        assert exp_resp.status_code == 200
        exp_body = exp_resp.json()
        assert exp_body["ai_summary_available"] is False
        assert "Not investment advice" in exp_body["disclaimer"]
    finally:
        app.dependency_overrides.clear()


def test_disclaimer_present_in_signal_and_chat_success():
    """Req 5: Signal and Chat success payloads include standard disclaimer field."""
    rate_limiter.clear()
    main._cache.clear()
    mock_db = MagicMock()
    mock_db.table.return_value.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[])

    mock_supa = MagicMock()
    mock_supa.table.return_value.select.return_value.eq.return_value.execute.return_value = MagicMock(
        data=[{
            "ticker": "RELIANCE.NS",
            "signal": "BUY",
            "confidence": 68.0,
            "model_probability": 68.0,
            "validation_accuracy": 61.0,
            "majority_baseline": 52.0,
            "validation_samples": 40,
            "low_confidence": False,
            "model_note": "Validated",
            "computed_at": "2026-12-15T10:00:00+05:30",
        }]
    )
    ok_groq = MagicMock()
    ok_groq.chat.completions.create.return_value = MagicMock(
        choices=[MagicMock(message=MagicMock(content="Educational breakdown for RELIANCE.NS."))]
    )

    app.dependency_overrides[get_user_id] = lambda: "u-disc-1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        with patch("main.supabase", mock_supa):
            sig_resp = client.get("/api/stock/RELIANCE.NS/signal", headers={"Authorization": "Bearer f"})
        assert sig_resp.status_code == 200
        sig_body = sig_resp.json()
        assert "disclaimer" in sig_body
        assert "Not investment advice" in sig_body["disclaimer"]
        assert sig_body["model_probability"] == 68.0

        with patch("ai_client.get_client", return_value=ok_groq):
            chat_resp = client.post(
                "/api/chat/assistant",
                json={"message": "What is RSI?"},
                headers={"Authorization": "Bearer f"},
            )
        assert chat_resp.status_code == 200
        assert "Not investment advice" in chat_resp.json()["disclaimer"]
    finally:
        app.dependency_overrides.clear()
