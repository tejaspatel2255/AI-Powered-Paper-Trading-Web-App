import json
import os
from pathlib import Path
import re
import sys
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import app

REPO_ROOT = Path(__file__).resolve().parent.parent


def test_dockerfile_and_render_yaml_exist():
    dockerfile = REPO_ROOT / "backend" / "Dockerfile"
    render_yaml = REPO_ROOT / "render.yaml"
    assert dockerfile.exists(), "Expected backend/Dockerfile to exist"
    assert render_yaml.exists(), "Expected render.yaml to exist"
    df_text = dockerfile.read_text(encoding="utf-8")
    assert "--proxy-headers" in df_text
    assert "--forwarded-allow-ips" in df_text
    ry_text = render_yaml.read_text(encoding="utf-8")
    assert "/health" in ry_text
    assert "worker.py" in ry_text


def test_pytest_moved_to_requirements_dev():
    req = (REPO_ROOT / "backend" / "requirements.txt").read_text(encoding="utf-8").lower()
    req_dev_path = REPO_ROOT / "backend" / "requirements-dev.txt"
    assert "pytest" not in req, "pytest must be moved out of requirements.txt"
    assert req_dev_path.exists(), "Expected backend/requirements-dev.txt to exist"
    req_dev = req_dev_path.read_text(encoding="utf-8").lower()
    assert "pytest" in req_dev
    assert "pyflakes" in req_dev


def test_health_liveness_and_readiness_split_no_allowed_origins():
    mock_supa = MagicMock()
    mock_supa.table.return_value.select.return_value.limit.return_value.execute.return_value = MagicMock(data=[{"id": "p1"}])

    client = TestClient(app)
    with patch("main.supabase", mock_supa):
        live_resp = client.get("/health")
    assert live_resp.status_code == 200
    live_body = live_resp.json()
    assert live_body["status"] == "healthy"
    assert "allowed_origins" not in live_body
    # Liveness probe must make ZERO DB calls
    mock_supa.table.assert_not_called()

    with patch("main.supabase", mock_supa), \
         patch("main.price_service.get_quote", return_value={"price": 2500.0, "is_stale": False}):
        ready_resp = client.get("/api/health/ready")
    assert ready_resp.status_code == 200
    ready_body = ready_resp.json()
    assert ready_body["supabase_reachable"] is True
    assert ready_body["price_provider_reachable"] is True
    assert "allowed_origins" not in ready_body

    # Legacy /api/health also must not expose allowed_origins
    with patch("main.supabase", mock_supa):
        leg_resp = client.get("/api/health")
    assert leg_resp.status_code == 200
    assert "allowed_origins" not in leg_resp.json()


def test_no_print_statements_in_main_and_json_logging():
    main_src = (REPO_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    print_lines = [ln for ln in main_src.splitlines() if re.match(r"^\s*print\(", ln)]
    assert len(print_lines) == 0, f"Found {len(print_lines)} print() calls in main.py"

    import logging_config
    rec = logging_config.JsonFormatter().format(
        logging_config.make_log_record("INFO", "request_complete", request_id="req-1", route="/health", latency_ms=1.2)
    )
    parsed = json.loads(rec)
    assert parsed["request_id"] == "req-1"
    assert parsed["route"] == "/health"


def test_docs_and_migration_script_exist():
    assert (REPO_ROOT / "scripts" / "apply_migrations.py").exists()
    assert (REPO_ROOT / "docs" / "RUNBOOK.md").exists()
    assert (REPO_ROOT / "docs" / "KNOWN_LIMITATIONS.md").exists()
