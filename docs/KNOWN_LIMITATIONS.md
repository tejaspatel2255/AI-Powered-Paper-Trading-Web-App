# StockSensei — Known Limitations

1. **Delayed / Best-Effort Market Data:** Quotes come from public `yfinance` feeds and may be delayed (~15 min) or temporarily unavailable. Live trades are rejected when prices are unavailable or stale (`is_stale=true`).
2. **No Brokerage, STT, GST, or Slippage:** Paper trades execute at the quoted price without simulated brokerage fees, Securities Transaction Tax (STT), stamp duty, or order-book slippage.
3. **Educational ML Signals Only:** Walk-forward Random Forest signals are educational model outputs trained on historical daily bars (`auto_adjust=False`). When out-of-sample accuracy does not beat the majority-class baseline, signals default to `HOLD` with `low_confidence=true`. Not investment advice.
4. **In-Memory Defaults on Single Instance:** Rate limiting and WebSocket price broadcasting use in-memory state by default. Multi-replica deployments should configure `REDIS_URL` for shared rate limiting and run `python worker.py` as a dedicated worker (`ENABLE_SIGNAL_WORKER=false` on extra web replicas).
5. **Market Hours Enforcement:** Orders are blocked outside NSE/BSE hours (`09:15–15:30 IST`, Mon–Fri, excluding `backend/nse_holidays.json`) unless `ALLOW_OFFHOURS_TRADING=true` is explicitly set.
