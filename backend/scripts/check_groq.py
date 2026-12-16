"""Diagnostic script to inspect live Groq models and test chat completions.

Usage:
    python backend/scripts/check_groq.py
    GROQ_MODEL=openai/gpt-oss-120b python backend/scripts/check_groq.py
"""

from __future__ import annotations

import json
import os
from pathlib import Path
import sys

from dotenv import load_dotenv
import requests


def main() -> int:
    backend_dir = Path(__file__).resolve().parent.parent
    env_path = backend_dir / ".env"
    if env_path.exists():
        load_dotenv(env_path, override=False)

    api_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not api_key:
        print("ERROR: GROQ_API_KEY is not set in environment or backend/.env.", file=sys.stderr)
        return 1

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    print("=== 1. GET https://api.groq.com/openai/v1/models ===")
    try:
        models_resp = requests.get(
            "https://api.groq.com/openai/v1/models",
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=20,
        )
        print(f"HTTP {models_resp.status_code}")
        if models_resp.ok:
            payload = models_resp.json()
            models = sorted(payload.get("data", []), key=lambda m: m.get("id", ""))
            print(f"Total models returned: {len(models)}")
            for m in models:
                mid = m.get("id", "<unknown>")
                owner = m.get("owned_by", "")
                ctx = m.get("context_window", "")
                print(f"  - {mid} (owned_by={owner}, context_window={ctx})")
        else:
            print(models_resp.text)
    except Exception as exc:
        print(f"Request error listing models: {type(exc).__name__}: {exc}")
        return 1

    configured_model = (os.getenv("GROQ_MODEL") or "llama-3.3-70b-versatile").strip()
    models_to_probe = [configured_model]
    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            if arg.strip() and arg.strip() not in models_to_probe:
                models_to_probe.append(arg.strip())

    for model_id in models_to_probe:
        print(f"\n=== 2. POST https://api.groq.com/openai/v1/chat/completions (model={model_id}) ===")
        body = {
            "model": model_id,
            "messages": [{"role": "user", "content": "Reply with exactly: OK"}],
            "max_completion_tokens": 200,
            "temperature": 0.0,
        }
        try:
            chat_resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=body,
                timeout=20,
            )
            print(f"HTTP {chat_resp.status_code}")
            try:
                parsed = chat_resp.json()
                print(json.dumps(parsed, indent=2))
            except ValueError:
                print(chat_resp.text)
        except Exception as exc:
            print(f"Request error calling chat completions: {type(exc).__name__}: {exc}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
