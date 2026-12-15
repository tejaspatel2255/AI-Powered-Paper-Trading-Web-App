from __future__ import annotations

from datetime import datetime
import logging
import queue
import threading
import time
from typing import Any, Dict, List, Optional

from ai_engine import train_and_predict_signal
from database import supabase as default_supabase
import market_data
import price_service

logger = logging.getLogger("uvicorn.info")

SCREENER_UNIVERSE = [
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "SBIN.NS", "WIPRO.NS", "HCLTECH.NS", "BAJFINANCE.NS", "MARUTI.NS",
    "TATAMOTORS.NS", "ADANIENT.NS", "ADANIPORTS.NS", "ULTRACEMCO.NS",
    "TITAN.NS", "ASIANPAINT.NS", "NESTLEIND.NS", "POWERGRID.NS",
    "NTPC.NS", "ONGC.NS", "COALINDIA.NS", "JSWSTEEL.NS", "TATASTEEL.NS",
    "HINDALCO.NS", "GRASIM.NS", "DRREDDY.NS", "SUNPHARMA.NS", "CIPLA.NS",
    "DIVISLAB.NS", "APOLLOHOSP.NS", "BAJAJFINSV.NS", "AXISBANK.NS",
    "KOTAKBANK.NS", "INDUSINDBK.NS", "HDFCLIFE.NS", "SBILIFE.NS",
    "BRITANNIA.NS", "DABUR.NS", "GODREJCP.NS", "MARICO.NS",
    "BHARTIARTL.NS", "TECHM.NS", "LTIM.NS", "MPHASIS.NS", "PERSISTENT.NS",
    "TATACONSUM.NS", "ITC.NS", "HINDUNILVR.NS", "EICHERMOT.NS", "HEROMOTOCO.NS",
]


def refresh_stock_signals(
    supabase_client: Any = None,
    tickers: Optional[List[str]] = None,
) -> int:
    """Train ML models in the background worker and persist rows into public.stock_signals."""
    db = supabase_client or default_supabase
    target_tickers = tickers or SCREENER_UNIVERSE
    updated = 0

    for ticker in target_tickers:
        try:
            res = train_and_predict_signal(ticker)
            if not res.get("success", False):
                continue
            row = {
                "ticker": ticker,
                "signal": res.get("signal", "HOLD"),
                "confidence": round(float(res.get("model_probability", res.get("confidence", 50.0))), 2),
                "model_probability": round(float(res.get("model_probability", res.get("confidence", 50.0))), 2),
                "validation_accuracy": (
                    round(float(res["validation_accuracy"]), 2)
                    if res.get("validation_accuracy") is not None
                    else None
                ),
                "majority_baseline": (
                    round(float(res["majority_baseline"]), 2)
                    if res.get("majority_baseline") is not None
                    else None
                ),
                "validation_samples": int(res.get("validation_samples", 0) or 0),
                "low_confidence": bool(res.get("low_confidence", False)),
                "model_note": str(res.get("model_note", ""))[:500],
                "computed_at": datetime.now(market_data.IST).isoformat(),
            }
            db.table("stock_signals").upsert(row, on_conflict="ticker").execute()
            updated += 1
        except Exception as exc:
            logger.warning(f"[WORKER] Failed to refresh signal for {ticker}: {exc}")
            continue

    return updated


MIN_LEADERBOARD_TRADES = 3
MIN_LEADERBOARD_AGE_HOURS = 24


def _is_trader_eligible(trader: dict) -> bool:
    """Return False for flagged accounts or accounts with < MIN_TRADES and < 24h age."""
    if bool(trader.get("is_flagged", False)):
        return False
    has_trade_info = "trade_count" in trader
    has_age_info = "created_at" in trader and trader.get("created_at") is not None
    if not has_trade_info and not has_age_info:
        return True
    trade_count = int(trader.get("trade_count", 0) or 0)
    if trade_count >= MIN_LEADERBOARD_TRADES:
        return True
    created_raw = trader.get("created_at")
    if created_raw:
        try:
            created_dt = datetime.fromisoformat(str(created_raw).replace("Z", "+00:00"))
            if created_dt.tzinfo is None:
                created_dt = created_dt.replace(tzinfo=market_data.IST)
            age_seconds = (datetime.now(market_data.IST) - created_dt.astimezone(market_data.IST)).total_seconds()
            if age_seconds >= MIN_LEADERBOARD_AGE_HOURS * 3600:
                return True
        except Exception:
            pass
    return False


def refresh_leaderboard_snapshot(
    supabase_client: Any = None,
    page_size: int = 100,
) -> int:
    """Aggregate traders via paginated SQL RPC, value holdings in batch, and upsert leaderboard_snapshots."""
    db = supabase_client or default_supabase
    all_traders: List[dict] = []
    offset = 0

    while True:
        rpc_res = db.rpc(
            "get_leaderboard_traders",
            {"p_limit": page_size, "p_offset": offset},
        ).execute()
        batch = rpc_res.data or []
        if not batch:
            break
        all_traders.extend(batch)
        if len(batch) < page_size:
            break
        offset += page_size

    all_traders = [t for t in all_traders if _is_trader_eligible(t)]
    if not all_traders:
        return 0

    unique_tickers = list({
        h["ticker"]
        for row in all_traders
        for h in (row.get("holdings") or [])
        if isinstance(h, dict) and h.get("ticker")
    })

    quotes_map = price_service.get_quotes(unique_tickers) if unique_tickers else {}
    resolved: Dict[str, dict] = {}
    for t in unique_tickers:
        q = quotes_map.get(t)
        if q is not None and q.get("price") is not None:
            resolved[t] = q
        else:
            lq = price_service.get_last_known_quote(t)
            if lq is not None and lq.get("price") is not None:
                resolved[t] = lq

    computed_at = datetime.now(market_data.IST).isoformat()
    snapshots: List[dict] = []

    for trader in all_traders:
        cash = float(trader.get("cash", 0.0))
        holdings = trader.get("holdings") or []
        holdings_value = 0.0
        valuation_unavailable = False
        is_stale = False

        for h in holdings:
            t = h.get("ticker")
            qty = float(h.get("quantity", 0))
            q = resolved.get(t)
            if q is None or q.get("price") is None:
                valuation_unavailable = True
                is_stale = True
                break
            if q.get("is_stale"):
                is_stale = True
            holdings_value += qty * float(q["price"])

        if valuation_unavailable:
            snapshots.append({
                "user_id": trader["user_id"],
                "username": trader.get("username") or "Anonymous Trader",
                "allows_copy": bool(trader.get("leader_allows_copy", False)),
                "cash": round(cash, 2),
                "holdings_value": None,
                "portfolio_value": None,
                "total_return_percent": None,
                "followers_count": int(trader.get("followers_count", 0)),
                "is_stale": True,
                "valuation_unavailable": True,
                "computed_at": computed_at,
            })
        else:
            total_val = cash + holdings_value
            ret_pct = ((total_val - 1000000.00) / 1000000.00) * 100
            snapshots.append({
                "user_id": trader["user_id"],
                "username": trader.get("username") or "Anonymous Trader",
                "allows_copy": bool(trader.get("leader_allows_copy", False)),
                "cash": round(cash, 2),
                "holdings_value": round(holdings_value, 2),
                "portfolio_value": round(total_val, 2),
                "total_return_percent": round(ret_pct, 4),
                "followers_count": int(trader.get("followers_count", 0)),
                "is_stale": is_stale,
                "valuation_unavailable": False,
                "computed_at": computed_at,
            })

    snapshots.sort(
        key=lambda x: (
            x["total_return_percent"] is not None,
            x["total_return_percent"] if x["total_return_percent"] is not None else float("-inf"),
        ),
        reverse=True,
    )
    for idx, row in enumerate(snapshots):
        row["rank"] = idx + 1

    db.table("leaderboard_snapshots").upsert(snapshots, on_conflict="user_id").execute()
    return len(snapshots)


def _log_copy_trade(
    db: Any,
    leader_id: str,
    follower_id: str,
    ticker: str,
    trade_type: str,
    requested_qty: float,
    executed_qty: float,
    price: float,
    status: str,
    error_message: Optional[str] = None,
) -> None:
    try:
        db.table("copy_trade_log").insert({
            "leader_id": leader_id,
            "follower_id": follower_id,
            "ticker": ticker,
            "trade_type": trade_type,
            "requested_quantity": requested_qty,
            "executed_quantity": executed_qty,
            "price": round(float(price), 2),
            "status": status,
            "error_message": error_message,
        }).execute()
    except Exception as exc:
        logger.warning(f"[COPY_TRADE] Failed writing copy_trade_log: {exc}")


def _notify_follower(db: Any, follower_id: str, title: str, message: str, notif_type: str = "info") -> None:
    try:
        db.table("notifications").insert({
            "user_id": follower_id,
            "title": title,
            "message": message,
            "type": notif_type,
            "is_read": False,
        }).execute()
    except Exception as exc:
        logger.warning(f"[COPY_TRADE] Failed writing notification for {follower_id}: {exc}")


def process_copy_trade_event(
    supabase_client: Any,
    leader_id: str,
    ticker: str,
    trade_type: str,
    leader_qty: float,
    leader_portfolio_value: float,
    price: float,
) -> None:
    """Execute proportional follower copy-trades asynchronously and record status in copy_trade_log."""
    db = supabase_client or default_supabase
    trade_type = trade_type.upper()

    try:
        followers = (
            db.table("copy_trading")
            .select("follower_id")
            .eq("leader_id", leader_id)
            .eq("is_active", True)
            .execute()
            .data
            or []
        )
    except Exception as exc:
        logger.warning(f"[COPY_TRADE] Follower lookup failed for leader={leader_id}: {exc}")
        return

    if not followers:
        return

    trade_notional = float(leader_qty) * float(price)
    alloc_ratio = (
        min(1.0, trade_notional / float(leader_portfolio_value))
        if leader_portfolio_value and leader_portfolio_value > 0
        else 0.0
    )

    for follower in followers:
        fid = follower["follower_id"]
        scaled_qty = int(leader_qty)
        try:
            fp = db.table("portfolios").select("*").eq("user_id", fid).execute().data
            if not fp:
                _log_copy_trade(db, leader_id, fid, ticker, trade_type, scaled_qty, 0, price, "failed", "Follower portfolio not found")
                _notify_follower(db, fid, f"⚠️ Copy Trade Failed: {trade_type} {ticker}", "Could not mirror trade because your portfolio was not found.", "alert")
                continue

            f_portfolio = fp[0]
            fpid = f_portfolio["id"]
            follower_cash = float(f_portfolio["cash"])

            f_holdings = db.table("holdings").select("ticker, quantity, avg_buy_price").eq("portfolio_id", fpid).execute().data or []
            follower_holdings_val = 0.0
            if f_holdings:
                h_quotes = price_service.get_quotes([h["ticker"] for h in f_holdings])
                for h in f_holdings:
                    q = h_quotes.get(h["ticker"]) or price_service.get_last_known_quote(h["ticker"])
                    val_price = float(q["price"]) if (q and q.get("price") is not None) else float(h.get("avg_buy_price", 0.0))
                    follower_holdings_val += float(h["quantity"]) * val_price

            follower_portfolio_value = follower_cash + follower_holdings_val
            if alloc_ratio > 0 and follower_portfolio_value > 0:
                scaled_qty = int((follower_portfolio_value * alloc_ratio) // price)

            if trade_type == "BUY":
                if scaled_qty <= 0 or follower_cash < price:
                    _log_copy_trade(db, leader_id, fid, ticker, "BUY", max(1, scaled_qty), 0, price, "skipped_insufficient_cash", "Insufficient cash for proportional allocation")
                    _notify_follower(db, fid, f"⚠️ Copy Trade Skipped: BUY {ticker}", f"Skipped copying BUY {ticker} due to insufficient virtual cash.", "alert")
                    continue

                copy_qty = min(scaled_qty, int(follower_cash // price))
                if copy_qty <= 0:
                    _log_copy_trade(db, leader_id, fid, ticker, "BUY", scaled_qty, 0, price, "skipped_insufficient_cash", "Insufficient cash")
                    _notify_follower(db, fid, f"⚠️ Copy Trade Skipped: BUY {ticker}", f"Skipped copying BUY {ticker} due to insufficient virtual cash.", "alert")
                    continue

                db.rpc("execute_trade", {
                    "p_user_id": fid,
                    "p_ticker": ticker,
                    "p_trade_type": "BUY",
                    "p_quantity": copy_qty,
                    "p_price": price,
                }).execute()

                _log_copy_trade(db, leader_id, fid, ticker, "BUY", scaled_qty, copy_qty, price, "executed")
                _notify_follower(db, fid, f"🔄 Copy Trade: BUY {ticker}", f"Auto-copied a BUY of {copy_qty} shares of {ticker} at ₹{price:.2f}")

            elif trade_type == "SELL":
                existing = [h for h in f_holdings if h["ticker"] == ticker]
                hold_qty = int(float(existing[0]["quantity"])) if existing else 0
                if hold_qty <= 0:
                    _log_copy_trade(db, leader_id, fid, ticker, "SELL", max(1, scaled_qty), 0, price, "skipped_insufficient_holding", "No holding to sell")
                    continue

                copy_qty = min(max(1, scaled_qty), hold_qty)
                db.rpc("execute_trade", {
                    "p_user_id": fid,
                    "p_ticker": ticker,
                    "p_trade_type": "SELL",
                    "p_quantity": copy_qty,
                    "p_price": price,
                }).execute()

                _log_copy_trade(db, leader_id, fid, ticker, "SELL", scaled_qty, copy_qty, price, "executed")
                _notify_follower(db, fid, f"🔄 Copy Trade: SELL {ticker}", f"Auto-copied a SELL of {copy_qty} shares of {ticker} at ₹{price:.2f}")

        except Exception as exc:
            logger.warning(f"[COPY_TRADE] Execution failed for follower={fid}: {exc}")
            _log_copy_trade(db, leader_id, fid, ticker, trade_type, max(1, scaled_qty), 0, price, "failed", str(exc)[:300])
            _notify_follower(db, fid, f"⚠️ Copy Trade Failed: {trade_type} {ticker}", f"Auto-copy for {ticker} failed. Please check your portfolio.", "alert")


# Background copy-trade queue & worker thread
_copy_trade_queue: queue.Queue = queue.Queue(maxsize=1000)
_copy_worker_started = False
_copy_worker_lock = threading.Lock()


def _copy_trade_worker_loop() -> None:
    while True:
        item = _copy_trade_queue.get()
        try:
            process_copy_trade_event(**item)
        except Exception as exc:
            logger.warning(f"[COPY_TRADE] Worker loop error: {exc}")
        finally:
            _copy_trade_queue.task_done()


def ensure_copy_trade_worker() -> None:
    global _copy_worker_started
    with _copy_worker_lock:
        if not _copy_worker_started:
            t = threading.Thread(target=_copy_trade_worker_loop, daemon=True)
            t.start()
            _copy_worker_started = True


def enqueue_copy_trade(
    leader_id: str,
    ticker: str,
    trade_type: str,
    leader_qty: float,
    leader_portfolio_value: float,
    price: float,
    supabase_client: Any = None,
) -> bool:
    ensure_copy_trade_worker()
    try:
        _copy_trade_queue.put_nowait({
            "supabase_client": supabase_client or default_supabase,
            "leader_id": leader_id,
            "ticker": ticker,
            "trade_type": trade_type,
            "leader_qty": leader_qty,
            "leader_portfolio_value": leader_portfolio_value,
            "price": price,
        })
        return True
    except queue.Full:
        logger.warning("[COPY_TRADE] Queue full; dropping copy trade event")
        return False


def run_signal_and_snapshot_loop(
    stop_event: Optional[threading.Event] = None,
    seed_challenges_fn: Optional[Any] = None,
) -> None:
    """Periodic loop for standalone worker or in-process signal/snapshot refresh."""
    iteration = 0
    while stop_event is None or not stop_event.is_set():
        try:
            refresh_leaderboard_snapshot()
            if iteration % 15 == 0:
                refresh_stock_signals()
            if seed_challenges_fn is not None and iteration % 60 == 0:
                seed_challenges_fn()
        except Exception as exc:
            logger.warning(f"[WORKER] Signal/snapshot loop error: {exc}")
        iteration += 1
        for _ in range(60):
            if stop_event is not None and stop_event.is_set():
                break
            time.sleep(1)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    logger.info("Starting standalone StockSensei background worker...")
    refresh_stock_signals()
    refresh_leaderboard_snapshot()
    run_signal_and_snapshot_loop()
