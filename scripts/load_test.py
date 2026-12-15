"""
Concurrent load test script (50 concurrent users) for /api/portfolio, /api/screener, /api/leaderboard.
Runs offline against FastAPI TestClient with mocked Supabase & price data, or against a live BASE_URL.
"""
from concurrent.futures import ThreadPoolExecutor
import os
import statistics
import sys
import time
from unittest.mock import MagicMock, patch

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault("ENABLE_ALERT_WORKER", "false")
os.environ.setdefault("ENABLE_PRICE_WORKER", "false")
os.environ.setdefault("ENABLE_SIGNAL_WORKER", "false")
os.environ.setdefault("SUPABASE_URL", "https://mock.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "mock-service-key")
os.environ.setdefault("GROQ_API_KEY", "mock-groq-key")


def _bench_endpoint(client, method_path, headers, concurrency=50):
    latencies_ms = []
    statuses = []

    def one_call(_):
        t0 = time.perf_counter()
        resp = client.get(method_path, headers=headers)
        dt = (time.perf_counter() - t0) * 1000.0
        return resp.status_code, dt

    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        for st, dt in pool.map(one_call, range(concurrency)):
            statuses.append(st)
            latencies_ms.append(dt)

    latencies_ms.sort()
    p50 = statistics.median(latencies_ms)
    p95 = latencies_ms[int(0.95 * len(latencies_ms)) - 1]
    avg = statistics.mean(latencies_ms)
    return {
        "endpoint": method_path,
        "requests": concurrency,
        "ok_200": sum(1 for s in statuses if s == 200),
        "avg_ms": round(avg, 2),
        "p50_ms": round(p50, 2),
        "p95_ms": round(p95, 2),
        "max_ms": round(max(latencies_ms), 2),
    }


def run_offline_benchmark():
    from fastapi.testclient import TestClient
    import pandas as pd
    import main
    from main import app, get_user_db, get_user_id, rate_limiter

    mock_db = MagicMock()
    mock_supa = MagicMock()

    def tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.in_.return_value = t
        t.order.return_value = t
        t.range.return_value = t
        if name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p1", "user_id": "u1", "cash": 500000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(
                data=[{"id": "h1", "portfolio_id": "p1", "ticker": "RELIANCE.NS", "quantity": 10, "avg_buy_price": 2500.0}]
            )
        elif name == "stock_signals":
            t.execute.return_value = MagicMock(
                data=[{
                    "ticker": "RELIANCE.NS",
                    "signal": "BUY",
                    "confidence": 80.0,
                    "validation_accuracy": 65.0,
                    "model_note": "Worker",
                    "computed_at": "2026-12-15T10:00:00+05:30",
                }]
            )
        elif name == "leaderboard_snapshots":
            t.execute.return_value = MagicMock(
                data=[{
                    "user_id": "u1",
                    "username": "trader1",
                    "allows_copy": True,
                    "cash": 500000.0,
                    "holdings_value": 25500.0,
                    "portfolio_value": 525500.0,
                    "total_return_percent": -47.45,
                    "followers_count": 1,
                    "is_stale": False,
                    "valuation_unavailable": False,
                    "rank": 1,
                    "computed_at": "2026-12-15T10:00:00+05:30",
                }]
            )
        elif name == "profiles":
            t.execute.return_value = MagicMock(data=[{"id": "u1", "username": "trader1", "leader_allows_copy": True}])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_db.table.side_effect = tbl
    mock_supa.table.side_effect = tbl
    mock_supa.rpc.return_value.execute.return_value = MagicMock(data=[])

    df = pd.DataFrame(
        {("Close", t): [2500.0, 2550.0] for t in main.all_tickers},
        index=pd.date_range("2026-12-14", periods=2, freq="1D"),
    )
    df.columns = pd.MultiIndex.from_tuples(df.columns)

    app.dependency_overrides[get_user_id] = lambda: "load-user-1"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    rate_limiter.clear()
    client = TestClient(app)
    headers = {"Authorization": "Bearer fake"}

    with patch("main.supabase", mock_supa), \
         patch("main.yf.download", return_value=df):
        for ep in ("/api/portfolio", "/api/screener", "/api/leaderboard?limit=50&offset=0"):
            rate_limiter.clear()
            res = _bench_endpoint(client, ep, headers, concurrency=50)
            print(res)

    app.dependency_overrides.clear()


if __name__ == "__main__":
    run_offline_benchmark()
