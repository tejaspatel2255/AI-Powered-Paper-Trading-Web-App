from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sys
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import main
import market_data
from main import app, get_user_db, get_user_id, rate_limiter, seed_challenges


def test_migration_009_fair_competitions_exists():
    """Migration 009 adds pre_existing_holdings, flagged_accounts, and fairness RPC updates."""
    repo_root = Path(__file__).resolve().parent.parent
    mig_path = repo_root / "supabase" / "migrations" / "009_fair_competitions.sql"
    assert mig_path.exists(), "Expected supabase/migrations/009_fair_competitions.sql to exist"
    sql = mig_path.read_text(encoding="utf-8")
    assert "pre_existing_holdings" in sql
    assert "flagged_accounts" in sql
    assert "get_leaderboard_traders" in sql


def test_join_challenge_ignores_faked_starting_value():
    """Faked client starting_value in POST /join is ignored; server computes starting_value from portfolio."""
    mock_db = MagicMock()
    mock_supa = MagicMock()
    now_ist = datetime.now(market_data.IST)
    end_ist = (now_ist + timedelta(days=2)).isoformat()

    def db_tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        if name == "challenge_participants":
            t.execute.return_value = MagicMock(data=[])
        elif name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p-join", "user_id": "u-join", "cash": 750000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(
                data=[{"ticker": "RELIANCE.NS", "quantity": 100, "avg_buy_price": 2400.0}]
            )
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    supa_tables = {}

    def supa_tbl(name):
        if name in supa_tables:
            return supa_tables[name]
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.insert.return_value = t
        if name == "challenges":
            t.execute.return_value = MagicMock(
                data=[{
                    "id": "ch-1",
                    "title": "NIFTY IT Sprint",
                    "challenge_type": "sector_restricted",
                    "target_tickers": ["TCS.NS"],
                    "is_active": True,
                    "end_date": end_ist,
                }]
            )
        else:
            t.execute.return_value = MagicMock(data=[{"id": "cp-1"}])
        supa_tables[name] = t
        return t

    mock_db.table.side_effect = db_tbl
    mock_supa.table.side_effect = supa_tbl

    app.dependency_overrides[get_user_id] = lambda: "u-join"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        with patch("main.supabase", mock_supa), \
             patch("main.price_service.get_quotes", return_value={"RELIANCE.NS": {"price": 2500.0, "is_stale": False}}):
            resp = client.post(
                "/api/challenges/ch-1/join",
                json={"starting_value": 1.0, "return_percent": 9999.0},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code == 200
        # Server computed 750,000 cash + 100 * 2,500 holdings = 1,000,000.0 (NOT client's 1.0)
        cp_table = supa_tables.get("challenge_participants")
        assert cp_table is not None, "Expected challenge_participants table call"
        inserted = cp_table.insert.call_args.args[0]
        assert inserted["starting_value"] == 1000000.0
        assert "pre_existing_holdings" in inserted
        assert inserted["pre_existing_holdings"][0]["ticker"] == "RELIANCE.NS"
    finally:
        app.dependency_overrides.clear()


def test_pre_existing_holdings_excluded_and_flagged_not_eligible():
    """Pre-existing holdings before join do not inflate challenge returns and are flagged 'not eligible'."""
    now_ist = datetime.now(market_data.IST)
    join_ts = (now_ist - timedelta(hours=2)).isoformat()
    mock_supa = MagicMock()

    def supa_tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.in_.return_value = t
        t.order.return_value = t
        t.gte.return_value = t
        if name == "challenge_participants":
            t.execute.return_value = MagicMock(data=[{
                "user_id": "u-pre",
                "starting_value": 1000000.0,
                "current_value": 1000000.0,
                "return_percent": 0.0,
                "joined_at": join_ts,
                "pre_existing_holdings": [
                    {"ticker": "RELIANCE.NS", "quantity": 100.0, "status": "not eligible"}
                ],
            }])
        elif name == "profiles":
            t.execute.return_value = MagicMock(data=[{"id": "u-pre", "username": "preholder"}])
        elif name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p-pre", "user_id": "u-pre", "cash": 750000.0}])
        elif name == "holdings":
            # Pre-existing RELIANCE.NS surged from 2500 -> 4000, but user made NO post-join trades!
            t.execute.return_value = MagicMock(data=[{"portfolio_id": "p-pre", "ticker": "RELIANCE.NS", "quantity": 100.0}])
        elif name == "trades":
            t.execute.return_value = MagicMock(data=[])
        elif name == "flagged_accounts":
            t.execute.return_value = MagicMock(data=[])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_supa.table.side_effect = supa_tbl
    app.dependency_overrides[get_user_id] = lambda: "u-viewer"
    try:
        client = TestClient(app)
        with patch("main.supabase", mock_supa), \
             patch("main.price_service.get_quotes", return_value={"RELIANCE.NS": {"price": 4000.0, "is_stale": False}}):
            resp = client.get("/api/challenges/ch-it/leaderboard", headers={"Authorization": "Bearer fake"})
        assert resp.status_code == 200
        rows = resp.json()
        assert len(rows) == 1
        assert rows[0]["return_percent"] == 0.0
        assert rows[0]["ineligible_holdings"][0]["ticker"] == "RELIANCE.NS"
        assert rows[0]["ineligible_holdings"][0]["status"] == "not eligible"
    finally:
        app.dependency_overrides.clear()


def test_ist_week_boundaries_monday_to_sunday():
    """IST week runs Monday 00:00:00 to Sunday 23:59:59 Asia/Kolkata (even when UTC is still Sunday)."""
    # Sunday 2026-12-13 20:00:00 UTC == Monday 2026-12-14 01:30:00 IST!
    utc_dt = datetime(2026, 12, 13, 20, 0, 0, tzinfo=timezone.utc)
    start_ist, end_ist = market_data.get_ist_week_bounds(utc_dt)
    assert start_ist.year == 2026 and start_ist.month == 12 and start_ist.day == 14
    assert start_ist.hour == 0 and start_ist.minute == 0 and start_ist.second == 0
    assert end_ist.year == 2026 and end_ist.month == 12 and end_ist.day == 20
    assert end_ist.hour == 23 and end_ist.minute == 59 and end_ist.second == 59

    # seed_challenges must insert IST week bounds
    mock_supa = MagicMock()
    t = MagicMock()
    t.select.return_value = t
    t.eq.return_value = t
    t.gte.return_value = t
    t.lt.return_value = t
    t.update.return_value = t
    t.insert.return_value = t
    t.execute.return_value = MagicMock(data=[])
    mock_supa.table.return_value = t

    with patch("main.supabase", mock_supa):
        seed_challenges()

    inserted_rows = t.insert.call_args.args[0]
    assert "+05:30" in inserted_rows[0]["start_date"]
    assert "23:59:59+05:30" in inserted_rows[0]["end_date"]


def test_restricted_ticker_blocked_in_active_challenge():
    """Buying a restricted ticker while in an active challenge is blocked with 400."""
    rate_limiter.clear()
    mock_db = MagicMock()
    future_end = (datetime.now(market_data.IST) + timedelta(days=2)).isoformat()

    def db_tbl(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        if name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p1", "cash": 500000.0}])
        elif name == "holdings":
            t.execute.return_value = MagicMock(data=[])
        elif name == "challenge_participants":
            t.execute.return_value = MagicMock(data=[{
                "challenge_id": "ch-it",
                "challenges": {
                    "id": "ch-it",
                    "title": "NIFTY IT Sprint",
                    "challenge_type": "sector_restricted",
                    "target_tickers": ["TCS.NS", "INFY.NS"],
                    "is_active": True,
                    "end_date": future_end,
                },
            }])
        return t

    mock_db.table.side_effect = db_tbl
    app.dependency_overrides[get_user_id] = lambda: "u-block"
    app.dependency_overrides[get_user_db] = lambda: mock_db
    try:
        client = TestClient(app)
        with patch("main.get_current_price", return_value=2500.0):
            resp = client.post(
                "/api/trade",
                json={"ticker": "RELIANCE.NS", "trade_type": "BUY", "quantity": 1},
                headers={"Authorization": "Bearer fake"},
            )
        assert resp.status_code == 400
        assert "not allowed" in resp.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_leaderboard_hides_flagged_and_ineligible_new_accounts_and_supports_weekly():
    """Leaderboard separates all_time vs this_week, excludes flagged accounts, and requires N trades or 1 day age."""
    now_utc = datetime.now(timezone.utc)
    mock_supa = MagicMock()
    mock_supa.table.return_value.select.return_value.order.return_value.range.return_value.execute.return_value = MagicMock(data=[])

    # u-flagged: suspicious account (excluded)
    # u-brandnew: 0 trades, 10 minutes old (excluded)
    # u-valid: 5 trades, 2 hours old -> meets min N trades (included)
    mock_supa.rpc.return_value.execute.return_value = MagicMock(
        data=[
            {
                "user_id": "u-flagged",
                "username": "cheater",
                "leader_allows_copy": False,
                "cash": 5000000.0,
                "holdings": [],
                "followers_count": 0,
                "trade_count": 20,
                "created_at": (now_utc - timedelta(days=5)).isoformat(),
                "is_flagged": True,
            },
            {
                "user_id": "u-brandnew",
                "username": "newbie",
                "leader_allows_copy": False,
                "cash": 1000000.0,
                "holdings": [],
                "followers_count": 0,
                "trade_count": 0,
                "created_at": (now_utc - timedelta(minutes=10)).isoformat(),
                "is_flagged": False,
            },
            {
                "user_id": "u-valid",
                "username": "fairtrader",
                "leader_allows_copy": False,
                "cash": 900000.0,
                "holdings": [{"ticker": "TCS.NS", "quantity": 30}],
                "followers_count": 1,
                "trade_count": 5,
                "created_at": (now_utc - timedelta(hours=2)).isoformat(),
                "is_flagged": False,
            },
        ]
    )

    main._cache.clear()
    client = TestClient(app)
    with patch("main.supabase", mock_supa), \
         patch("main.price_service.get_quotes", return_value={"TCS.NS": {"price": 4000.0, "is_stale": False}}):
        resp_all = client.get("/api/leaderboard?period=all_time&limit=50&offset=0")
    assert resp_all.status_code == 200
    rows_all = resp_all.json()
    usernames = [r["username"] for r in rows_all]
    assert "cheater" not in usernames
    assert "newbie" not in usernames
    assert usernames == ["fairtrader"]

    # Also test period=this_week returns 200 with period metadata or weekly ranking
    def tbl_weekly(name):
        t = MagicMock()
        t.select.return_value = t
        t.eq.return_value = t
        t.in_.return_value = t
        t.gte.return_value = t
        t.lte.return_value = t
        t.order.return_value = t
        t.range.return_value = t
        if name == "trades":
            t.execute.return_value = MagicMock(data=[
                {
                    "portfolio_id": "p-valid",
                    "ticker": "TCS.NS",
                    "trade_type": "BUY",
                    "quantity": 10,
                    "price": 3900.0,
                    "timestamp": now_utc.isoformat(),
                }
            ])
        elif name == "portfolios":
            t.execute.return_value = MagicMock(data=[{"id": "p-valid", "user_id": "u-valid"}])
        else:
            t.execute.return_value = MagicMock(data=[])
        return t

    mock_supa.table.side_effect = tbl_weekly
    main._cache.clear()
    with patch("main.supabase", mock_supa), \
         patch("main.price_service.get_quotes", return_value={"TCS.NS": {"price": 4000.0, "is_stale": False}}):
        resp_wk = client.get("/api/leaderboard?period=this_week&limit=50&offset=0")
    assert resp_wk.status_code == 200
    rows_wk = resp_wk.json()
    assert len(rows_wk) == 1
    assert rows_wk[0]["username"] == "fairtrader"
    # +100 per share on 10 weekly shares = +1,000 / 1,000,000 = +0.1% weekly return
    assert rows_wk[0]["totalReturnPercent"] == 0.1
