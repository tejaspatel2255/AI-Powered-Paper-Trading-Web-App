import os
import sys
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import app, get_user_db, get_user_id


def test_account_export_requires_auth():
    client = TestClient(app)
    resp = client.get("/api/account/export")
    assert resp.status_code == 401


def test_account_delete_requires_auth():
    client = TestClient(app)
    resp = client.delete("/api/account")
    assert resp.status_code == 401


def test_account_export_returns_user_data_bundle():
    mock_db = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.order.return_value = t
        if name == "profiles":
            t.execute.return_value = MagicMock(data=[{"id": "u-exp", "username": "exporter"}])
        elif name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p-exp", "user_id": "u-exp", "cash": 950000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(data=[{"ticker": "TCS.NS", "quantity": 5}])
        elif name == "trades":
            t.execute.return_value = MagicMock(data=[{"ticker": "TCS.NS", "trade_type": "BUY", "quantity": 5}])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_db.table.side_effect = tbl
    app.dependency_overrides[get_user_id] = lambda: "u-exp"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        resp = client.get("/api/account/export", headers={"Authorization": "Bearer fake"})
        assert resp.status_code == 200
        body = resp.json()
        assert body["user_id"] == "u-exp"
        assert body["profile"]["username"] == "exporter"
        assert len(body["holdings"]) == 1
        assert len(body["trades"]) == 1
        assert "exported_at" in body
    finally:
        app.dependency_overrides.clear()


def test_account_delete_removes_auth_user_via_service_role():
    mock_supa = MagicMock()
    mock_supa.table.return_value.delete.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
    mock_supa.auth.admin.delete_user.return_value = MagicMock()

    app.dependency_overrides[get_user_id] = lambda: "u-del-1"
    try:
        client = TestClient(app)
        with patch("main.supabase", mock_supa):
            resp = client.delete("/api/account", headers={"Authorization": "Bearer fake"})
        assert resp.status_code == 200
        assert resp.json()["success"] is True
        mock_supa.auth.admin.delete_user.assert_called_once_with("u-del-1")
    finally:
        app.dependency_overrides.clear()
