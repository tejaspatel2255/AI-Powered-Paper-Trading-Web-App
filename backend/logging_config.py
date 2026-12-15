import datetime
import hashlib
import json
import logging
import os
from typing import Any, Optional


def hash_user_id(user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    return hashlib.sha256(str(user_id).encode("utf-8")).hexdigest()[:12]


class JsonFormatter(logging.Formatter):
    """Formats log records as single-line structured JSON."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "ts": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for field in ("request_id", "user_id_hash", "route", "method", "status_code", "latency_ms"):
            val = getattr(record, field, None)
            if val is not None:
                payload[field] = val
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def make_log_record(level: str, message: str, **fields: Any) -> logging.LogRecord:
    rec = logging.LogRecord(
        name="stocksensei",
        level=getattr(logging, level.upper(), logging.INFO),
        pathname="",
        lineno=0,
        msg=message,
        args=(),
        exc_info=None,
    )
    for k, v in fields.items():
        setattr(rec, k, v)
    return rec


def configure_logging() -> logging.Logger:
    logger = logging.getLogger("uvicorn.info")
    if not any(isinstance(h.formatter, JsonFormatter) for h in logger.handlers):
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        logger.handlers = [handler]
        logger.propagate = False
    logger.setLevel(os.getenv("LOG_LEVEL", "INFO").upper())
    return logger


def init_sentry_if_configured() -> bool:
    """Initialize Sentry only when SENTRY_DSN is explicitly set (off by default)."""
    dsn = os.getenv("SENTRY_DSN", "").strip()
    if not dsn:
        return False
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=dsn,
            traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
            environment=os.getenv("ENVIRONMENT", "production"),
        )
        return True
    except Exception as exc:
        logging.getLogger("uvicorn.info").warning(f"Sentry initialization skipped: {exc}")
        return False
