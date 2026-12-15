# StockSensei — Incident Runbook

## 1. Yahoo Finance (`yfinance`) Outage / Rate Limiting
- **Symptoms:** `/api/health/ready` reports `"price_provider_reachable": false`; Portfolio shows `"Price unavailable"` / `"partial": true`; Screener returns `{"available": false}`.
- **Mitigation:**
  1. Confirm `price_service` is not returning fake numbers (by design, trades are blocked if live prices are unavailable or stale).
  2. Check Railway/Render logs for HTTP 429 or timeout warnings from `yfinance`.
  3. If needed, restart the backend worker/web service to clear transient socket state, or switch `PriceProvider` in `backend/price_service.py` to a licensed market data feed.

## 2. Groq AI Outage / Quota Exhaustion
- **Symptoms:** `/api/chat/assistant` returns HTTP `503`; `/api/portfolio/audit` returns `"ai_available": false`; `/api/signal/explain` returns `"ai_summary_available": false`.
- **Mitigation:**
  1. Check `GROQ_API_KEY` validity and rate/quota usage in the Groq Console.
  2. Core trading, portfolio, watchlist, and precomputed ML signals (`stock_signals`) continue operating normally without Groq.

## 3. Supabase Database Outage
- **Symptoms:** `/api/health/ready` returns HTTP `503` with `"supabase_reachable": false` (`/health` liveness still returns `200`).
- **Mitigation:**
  1. Check [Supabase Status](https://status.supabase.com) and your project's connection/CPU metrics.
  2. Verify `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_JWT_SECRET` in Railway/Render environment variables.

## 4. Rollback Procedure
1. **Application Rollback:** In Vercel Deployments or Railway/Render Deployments, promote the previous green deployment, or run `git revert <bad_commit>` on `main`.
2. **Database Safety:** Migrations `001`–`010` are additive and idempotent; do not drop tables on rollback unless data corruption occurred.
