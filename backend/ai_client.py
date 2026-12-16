"""Centralized Groq LLM client with fallback models, reasoning-budget handling, and typed errors."""

from __future__ import annotations

import logging
import os
import threading
import time
from typing import Any, Optional

from groq import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    BadRequestError,
    Groq,
    NotFoundError,
    RateLimitError,
)

logger = logging.getLogger("uvicorn.info")

DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
DEFAULT_GROQ_FALLBACK_MODELS = "openai/gpt-oss-20b"
DEFAULT_GROQ_TIMEOUT_SECONDS = 20.0
STATUS_CACHE_TTL_SECONDS = 300.0


class AIClientError(Exception):
    """Base typed exception raised by ai_client."""

    status_code: int = 502
    error_code: str = "ai_upstream_error"
    user_message: str = "AI service is temporarily unavailable. Please try again shortly."
    retry_after: Optional[int] = None

    def __init__(self, message: Optional[str] = None, retry_after: Optional[int] = None):
        if message:
            self.user_message = message
        self.retry_after = retry_after
        super().__init__(self.user_message)


class AINotConfigured(AIClientError):
    status_code = 503
    error_code = "ai_not_configured"
    user_message = "AI service is not configured."


class AIModelUnavailable(AIClientError):
    status_code = 502
    error_code = "ai_model_unavailable"
    user_message = "Configured AI model is currently unavailable. Please try again shortly."


class AIRateLimited(AIClientError):
    status_code = 429
    error_code = "ai_rate_limited"
    user_message = "AI service is busy right now. Please wait a moment and retry."


class AITimeout(AIClientError):
    status_code = 504
    error_code = "ai_timeout"
    user_message = "AI request timed out. Please try again."


class AIUpstreamError(AIClientError):
    status_code = 502
    error_code = "ai_upstream_error"
    user_message = "AI service encountered an upstream error. Please try again shortly."


_client_lock = threading.Lock()
_cached_client: Optional[Groq] = None
_cached_client_cfg: Optional[tuple[str, float]] = None

_status_lock = threading.Lock()
_status_cache: dict[str, Any] = {
    "expires_at": 0.0,
    "result": None,
}


def get_primary_model() -> str:
    val = (os.getenv("GROQ_MODEL") or DEFAULT_GROQ_MODEL).strip()
    return val or DEFAULT_GROQ_MODEL


def get_fallback_models() -> list[str]:
    raw = os.getenv("GROQ_FALLBACK_MODELS")
    if raw is None:
        raw = DEFAULT_GROQ_FALLBACK_MODELS
    models: list[str] = []
    for item in raw.split(","):
        cleaned = item.strip()
        if cleaned and cleaned not in models:
            models.append(cleaned)
    return models


def get_timeout_seconds() -> float:
    raw = (os.getenv("GROQ_TIMEOUT_SECONDS") or str(DEFAULT_GROQ_TIMEOUT_SECONDS)).strip()
    try:
        parsed = float(raw)
        return parsed if parsed > 0 else DEFAULT_GROQ_TIMEOUT_SECONDS
    except ValueError:
        return DEFAULT_GROQ_TIMEOUT_SECONDS


def reset_client() -> None:
    global _cached_client, _cached_client_cfg
    with _client_lock:
        _cached_client = None
        _cached_client_cfg = None


def clear_status_cache() -> None:
    with _status_lock:
        _status_cache["expires_at"] = 0.0
        _status_cache["result"] = None


def get_client() -> Groq:
    """Return a cached Groq client configured with timeout and max_retries=1."""
    global _cached_client, _cached_client_cfg
    api_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not api_key:
        raise AINotConfigured()

    timeout = get_timeout_seconds()
    cfg = (api_key, timeout)
    with _client_lock:
        if _cached_client is None or _cached_client_cfg != cfg:
            _cached_client = Groq(api_key=api_key, timeout=timeout, max_retries=1)
            _cached_client_cfg = cfg
        return _cached_client


def _is_reasoning_model(model_id: str) -> bool:
    lower = model_id.lower()
    return lower.startswith("openai/gpt-oss") or lower.startswith("qwen")


def _extract_retry_after(exc: Exception) -> Optional[int]:
    response = getattr(exc, "response", None)
    headers = getattr(response, "headers", None) if response is not None else None
    if not headers:
        return None
    raw = headers.get("retry-after") or headers.get("Retry-After")
    if raw is None:
        return None
    try:
        val = int(float(str(raw).strip()))
        return max(1, val)
    except (TypeError, ValueError):
        return None


def _is_rate_limit_error(exc: Exception) -> bool:
    if isinstance(exc, RateLimitError):
        return True
    return getattr(exc, "status_code", None) == 429


def _is_timeout_error(exc: Exception) -> bool:
    if isinstance(exc, (APITimeoutError, TimeoutError)):
        return True
    name = type(exc).__name__.lower()
    if "timeout" in name:
        return True
    msg = str(exc).lower()
    return "timed out" in msg or "timeout" in msg


def _is_model_unavailable_error(exc: Exception) -> bool:
    if isinstance(exc, NotFoundError):
        return True
    status_code = getattr(exc, "status_code", None)
    if status_code == 404:
        return True
    body = getattr(exc, "body", None)
    body_text = str(body).lower() if body is not None else ""
    msg = f"{str(exc).lower()} {body_text}"
    return any(
        token in msg
        for token in (
            "model_not_found",
            "model_decommissioned",
            "decommissioned",
            "does not exist",
            "model not found",
        )
    )


def _extract_content(response: Any) -> str:
    choices = getattr(response, "choices", None) or []
    if not choices:
        return ""
    message = getattr(choices[0], "message", None)
    if message is None:
        return ""
    content = getattr(message, "content", None)
    return content.strip() if isinstance(content, str) else ""


def _call_single_model(
    client: Groq,
    model_id: str,
    messages: list[dict[str, Any]],
    max_tokens: int,
    temperature: float,
) -> str:
    is_reasoning = _is_reasoning_model(model_id)
    budget = max(int(max_tokens or 800), 800) if is_reasoning else max(int(max_tokens or 800), 1)

    def _invoke(token_budget: int, use_reasoning_effort: bool) -> Any:
        kwargs: dict[str, Any] = {
            "model": model_id,
            "messages": messages,
            "max_completion_tokens": token_budget,
            "temperature": temperature,
        }
        if use_reasoning_effort:
            kwargs["reasoning_effort"] = "low"
        return client.chat.completions.create(**kwargs)

    try:
        response = _invoke(budget, use_reasoning_effort=is_reasoning)
    except BadRequestError as exc:
        if is_reasoning and "reasoning_effort" in str(exc).lower():
            response = _invoke(budget, use_reasoning_effort=False)
        else:
            raise

    content = _extract_content(response)
    if content:
        return content

    # Reasoning models may spend the initial budget on internal thoughts; retry once with a larger budget.
    larger_budget = max(budget * 2, 1600)
    logger.warning(f"[ai_client] Empty content from model={model_id}; retrying once with budget={larger_budget}")
    retry_response = _invoke(larger_budget, use_reasoning_effort=is_reasoning)
    retry_content = _extract_content(retry_response)
    if retry_content:
        return retry_content

    raise AIUpstreamError("AI model returned an empty response. Please try again.")


def chat_completion(
    messages: list[dict[str, Any]],
    max_tokens: int = 800,
    temperature: float = 0.4,
    purpose: str = "general",
) -> str:
    """Execute a chat completion using primary + fallback models with typed error mapping."""
    client = get_client()
    primary = get_primary_model()
    fallbacks = get_fallback_models()
    candidates = [primary] + [m for m in fallbacks if m != primary]

    last_model_err: Optional[Exception] = None

    for model_id in candidates:
        try:
            return _call_single_model(
                client=client,
                model_id=model_id,
                messages=messages,
                max_tokens=max_tokens,
                temperature=temperature,
            )
        except AIClientError:
            raise
        except Exception as exc:
            if _is_rate_limit_error(exc):
                retry_after = _extract_retry_after(exc)
                logger.warning(f"[ai_client] Rate limited on purpose={purpose} model={model_id} retry_after={retry_after}")
                raise AIRateLimited(retry_after=retry_after) from exc
            if _is_timeout_error(exc):
                logger.warning(f"[ai_client] Timeout on purpose={purpose} model={model_id}: {exc}")
                raise AITimeout() from exc
            if _is_model_unavailable_error(exc):
                logger.warning(f"[ai_client] Model unavailable purpose={purpose} model={model_id}: {exc}")
                last_model_err = exc
                continue
            if isinstance(exc, (APIStatusError, APIConnectionError)):
                logger.warning(f"[ai_client] Upstream error purpose={purpose} model={model_id}: {exc}")
                raise AIUpstreamError() from exc
            logger.warning(f"[ai_client] Unexpected error purpose={purpose} model={model_id}: {exc}")
            raise AIUpstreamError() from exc

    raise AIModelUnavailable() from last_model_err


def check_ai_status() -> dict[str, Any]:
    """Return cached {available, model} status via a lightweight Groq models check (max once per 5 min)."""
    primary = get_primary_model()
    api_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not api_key:
        return {"available": False, "model": primary}

    now = time.monotonic()
    with _status_lock:
        cached = _status_cache.get("result")
        if cached is not None and now < _status_cache.get("expires_at", 0.0) and cached.get("model") == primary:
            return dict(cached)

    available = False
    try:
        client = get_client()
        models_resp = client.models.list()
        available_ids = {getattr(m, "id", "") for m in (getattr(models_resp, "data", None) or [])}
        candidates = [primary] + get_fallback_models()
        available = any(c in available_ids for c in candidates)
    except Exception as exc:
        logger.warning(f"[ai_client] AI status check failed: {exc}")
        available = False

    result = {"available": available, "model": primary}
    with _status_lock:
        _status_cache["result"] = result
        _status_cache["expires_at"] = time.monotonic() + STATUS_CACHE_TTL_SECONDS
    return dict(result)
