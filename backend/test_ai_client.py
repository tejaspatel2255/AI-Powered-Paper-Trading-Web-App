"""Unit tests for backend/ai_client.py and hardened /api/chat/assistant + /api/ai/status."""

from __future__ import annotations

import os
from pathlib import Path
import re
import sys
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from groq import NotFoundError, RateLimitError
import httpx
import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ai_client
from main import app, get_user_db, get_user_id, rate_limiter


def _make_httpx_response(status_code: int, headers: dict | None = None, json_body: dict | None = None) -> httpx.Response:
    req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    return httpx.Response(status_code=status_code, headers=headers or {}, json=json_body or {}, request=req)


def _mock_db() -> MagicMock:
    db = MagicMock()
    db.table.return_value.select.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
    return db


@pytest.fixture(autouse=True)
def _reset_ai_state(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "test-groq-key-secret")
    monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
    monkeypatch.setenv("GROQ_FALLBACK_MODELS", "openai/gpt-oss-20b")
    ai_client.reset_client()
    ai_client.clear_status_cache()
    rate_limiter.clear()
    yield
    ai_client.reset_client()
    ai_client.clear_status_cache()
    app.dependency_overrides.clear()


def test_model_not_found_triggers_fallback():
    """When primary model returns 404/model_not_found, ai_client falls back to GROQ_FALLBACK_MODELS."""
    resp_404 = _make_httpx_response(404, json_body={"error": {"code": "model_not_found", "message": "not found"}})
    not_found_err = NotFoundError("model_not_found", response=resp_404, body={"error": {"code": "model_not_found"}})
    ok_resp = MagicMock(choices=[MagicMock(message=MagicMock(content="Fallback reply OK", reasoning="hidden"))])

    mock_groq = MagicMock()
    mock_groq.chat.completions.create.side_effect = [not_found_err, ok_resp]

    with patch("ai_client.get_client", return_value=mock_groq):
        out = ai_client.chat_completion(
            messages=[{"role": "user", "content": "Hi"}],
            max_tokens=200,
            purpose="unit_test",
        )

    assert out == "Fallback reply OK"
    assert mock_groq.chat.completions.create.call_count == 2
    first_call = mock_groq.chat.completions.create.call_args_list[0].kwargs
    second_call = mock_groq.chat.completions.create.call_args_list[1].kwargs
    assert first_call["model"] == "openai/gpt-oss-120b"
    assert second_call["model"] == "openai/gpt-oss-20b"
    assert first_call["reasoning_effort"] == "low"
    assert first_call["max_completion_tokens"] >= 800


def test_empty_content_retries_once_then_returns_502_on_chat():
    """Empty content from a reasoning model triggers one larger-budget retry, then fails with 502 if still empty."""
    empty_resp = MagicMock(choices=[MagicMock(message=MagicMock(content="   ", reasoning="internal thought"))])
    mock_groq = MagicMock()
    mock_groq.chat.completions.create.return_value = empty_resp

    app.dependency_overrides[get_user_id] = lambda: "u-empty"
    app.dependency_overrides[get_user_db] = _mock_db

    client = TestClient(app)
    with patch("ai_client.get_client", return_value=mock_groq):
        resp = client.post(
            "/api/chat/assistant",
            json={"message": "Explain RSI"},
            headers={"Authorization": "Bearer f"},
        )

    assert resp.status_code == 502
    body = resp.json()
    assert body["error_code"] == "ai_upstream_error"
    assert "internal thought" not in body["message"]
    # Primary model tried twice (initial + larger budget), no fallback on empty upstream error
    assert mock_groq.chat.completions.create.call_count == 2
    first_budget = mock_groq.chat.completions.create.call_args_list[0].kwargs["max_completion_tokens"]
    retry_budget = mock_groq.chat.completions.create.call_args_list[1].kwargs["max_completion_tokens"]
    assert retry_budget > first_budget


def test_429_rate_limit_maps_to_429_with_retry_after_and_no_secret_leak():
    """Upstream 429 maps to HTTP 429 JSON {error_code, message, retry_after} without leaking str(e)."""
    resp_429 = _make_httpx_response(429, headers={"retry-after": "17"})
    rl_err = RateLimitError("secret internal rate detail sk-12345", response=resp_429, body=None)

    mock_groq = MagicMock()
    mock_groq.chat.completions.create.side_effect = rl_err

    app.dependency_overrides[get_user_id] = lambda: "u-rl"
    app.dependency_overrides[get_user_db] = _mock_db

    client = TestClient(app)
    with patch("ai_client.get_client", return_value=mock_groq):
        resp = client.post(
            "/api/chat/assistant",
            json={"message": "Analyze TCS"},
            headers={"Authorization": "Bearer f"},
        )

    assert resp.status_code == 429
    body = resp.json()
    assert body["error_code"] == "ai_rate_limited"
    assert body["retry_after"] == 17
    assert "sk-12345" not in body["message"]
    assert "secret internal" not in body["message"]


def test_timeout_maps_to_504_without_leaking_exception_text():
    """Timeout maps to HTTP 504 with clean JSON error and no leaked str(e)."""
    mock_groq = MagicMock()
    mock_groq.chat.completions.create.side_effect = TimeoutError("sensitive socket stack 10.0.0.5:443")

    app.dependency_overrides[get_user_id] = lambda: "u-timeout"
    app.dependency_overrides[get_user_db] = _mock_db

    client = TestClient(app)
    with patch("ai_client.get_client", return_value=mock_groq):
        resp = client.post(
            "/api/chat/assistant",
            json={"message": "What is Nifty?"},
            headers={"Authorization": "Bearer f"},
        )

    assert resp.status_code == 504
    body = resp.json()
    assert body["error_code"] == "ai_timeout"
    assert "10.0.0.5" not in body["message"]


def test_missing_api_key_maps_to_503(monkeypatch):
    """Missing GROQ_API_KEY maps to HTTP 503 ai_not_configured."""
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    ai_client.reset_client()

    app.dependency_overrides[get_user_id] = lambda: "u-nokey"
    app.dependency_overrides[get_user_db] = _mock_db

    client = TestClient(app)
    resp = client.post(
        "/api/chat/assistant",
        json={"message": "Hello"},
        headers={"Authorization": "Bearer f"},
    )

    assert resp.status_code == 503
    assert resp.json()["error_code"] == "ai_not_configured"


def test_chat_passes_last_6_history_and_wraps_user_input():
    """Follow-up history (last 6 messages) is forwarded and user text is wrapped in <user_input> tags."""
    ok_resp = MagicMock(choices=[MagicMock(message=MagicMock(content="Sure, here is the follow-up.", reasoning="secret reasoning"))])
    mock_groq = MagicMock()
    mock_groq.chat.completions.create.return_value = ok_resp

    app.dependency_overrides[get_user_id] = lambda: "u-hist"
    app.dependency_overrides[get_user_db] = _mock_db

    history = [
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"msg-{i}"}
        for i in range(10)
    ]

    client = TestClient(app)
    with patch("ai_client.get_client", return_value=mock_groq):
        resp = client.post(
            "/api/chat/assistant",
            json={"message": "And now?", "ticker_context": "ITC.NS", "history": history},
            headers={"Authorization": "Bearer f"},
        )

    assert resp.status_code == 200
    assert resp.json()["reply"] == "Sure, here is the follow-up."
    assert "secret reasoning" not in resp.json()["reply"]

    sent_messages = mock_groq.chat.completions.create.call_args.kwargs["messages"]
    # 1 system + 6 history + 1 current user
    assert len(sent_messages) == 8
    assert sent_messages[0]["role"] == "system"
    assert "Selected Ticker Context: ITC.NS" in sent_messages[0]["content"]
    assert "<user_input>" in sent_messages[-1]["content"]
    assert "And now?" in sent_messages[-1]["content"]


def test_ai_status_endpoint_caches_for_5_minutes(monkeypatch):
    """GET /api/ai/status returns {available, model}, caches result, and never exposes key."""
    mock_groq = MagicMock()
    mock_groq.models.list.return_value = MagicMock(data=[MagicMock(id="openai/gpt-oss-120b")])

    client = TestClient(app)
    with patch("ai_client.get_client", return_value=mock_groq):
        r1 = client.get("/api/ai/status")
        r2 = client.get("/api/ai/status")

    assert r1.status_code == 200
    assert r1.json() == {"available": True, "model": "openai/gpt-oss-120b"}
    assert r2.json() == {"available": True, "model": "openai/gpt-oss-120b"}
    assert "test-groq-key-secret" not in r1.text
    assert mock_groq.models.list.call_count == 1

    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    ai_client.clear_status_cache()
    r3 = client.get("/api/ai/status")
    assert r3.status_code == 200
    assert r3.json() == {"available": False, "model": "openai/gpt-oss-120b"}


def test_main_has_no_hardcoded_models_or_direct_groq_calls():
    """Grep-based test: main.py must have no hard-coded llama/model strings or direct completions.create calls."""
    main_text = Path(__file__).with_name("main.py").read_text(encoding="utf-8")
    assert "llama-" not in main_text.lower()
    assert "chat.completions.create" not in main_text
    assert re.search(r'model\s*=\s*["\']', main_text) is None
