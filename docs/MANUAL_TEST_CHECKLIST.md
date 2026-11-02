# StockSensei: Manual Testing & QA Verification Checklist

This checklist contains step-by-step end-to-end verification tests to perform against a live, deployed instance of **StockSensei** connected to a real Supabase database and Groq AI instance.

---

## Prerequisites & Pre-Flight Check

Before starting manual verification:
1. Ensure all Supabase migrations (`001_initial_schema.sql` through `006_atomic_trading.sql`) have been executed in sequence in your Supabase SQL Editor.
2. Ensure environment variables are configured in Render (Backend) and Vercel (Frontend).
3. Open your browser DevTools (Console and Network tabs) to monitor requests and WebSocket connections.

---

## 1. User Authentication & Session Lifecycle

### 1.1 User Registration
- [ ] Navigate to `/register` (or click **Sign Up** from `/login`).
- [ ] Register with a valid email (e.g., `trader_test@example.com`) and password (min 6 characters).
- [ ] Confirm you are automatically logged in or redirected to `/login` with a success toast.
- [ ] Verify in Supabase table `portfolios` that a default portfolio is initialized with ₹1,000,000.00 cash balance.

### 1.2 User Login & JWT Persistence
- [ ] Log out if logged in.
- [ ] Navigate to `/login`.
- [ ] Log in with the registered credentials.
- [ ] Check DevTools > Application > Local Storage / Cookies to confirm the Supabase auth session token is stored.
- [ ] Refresh the page (`F5`) — confirm session persists without flashing or redirecting to `/login`.

---

## 2. Trading Operations & Portfolio Tracking

### 2.1 Buy Stock (Standard Execution)
- [ ] Go to `/trade` or click on a ticker on `/dashboard` (e.g., `RELIANCE.NS` or `TCS.NS`).
- [ ] Enter Quantity: `10`, Order Type: `BUY`.
- [ ] Click **Buy**.
- [ ] Confirm that:
  - A success toast appears with executed price and total cost.
  - Cash balance decreases by `(Price × 10)`.
  - The holding appears in your Holdings list on `/dashboard` and `/portfolio`.
  - A trade entry appears in your Trade History (`/history`).

### 2.2 Sell Partial Position
- [ ] From `/portfolio`, select your holding of 10 shares.
- [ ] Choose **SELL** with Quantity: `4`.
- [ ] Confirm:
  - Quantity drops from 10 to 6.
  - Cash balance increases by `(Current Price × 4)`.
  - Average buy price remains unchanged.
  - Trade record shows the partial sale.

### 2.3 Exit Position (Full Liquidation)
- [ ] On `/portfolio`, click the **Exit Position** (liquidate) button on the remaining 6 shares.
- [ ] Confirm the confirmation modal / prompt.
- [ ] Confirm:
  - The holding is completely removed from active holdings.
  - Realized Profit/Loss is recorded in `exited_trades`.
  - Cash balance is credited with the entire liquidation value.

---

## 3. Concurrency & Overspend Protection (Atomic PL/pgSQL Check)

### 3.1 Race Condition / Double-Spend Prevention
- [ ] Note current cash balance (e.g., ₹50,000 remaining).
- [ ] Open two browser windows / tabs side-by-side on the `/trade` page for `RELIANCE.NS`.
- [ ] Set quantities in both tabs such that each order costs ₹40,000 (total ₹80,000, exceeding ₹50,000).
- [ ] Click **Buy** almost simultaneously in both tabs.
- [ ] **Expected Result**:
  - Exactly one order succeeds.
  - The second order fails with `Insufficient cash balance` (HTTP 400).
  - Cash balance never goes negative.

---

## 4. AI Engine & Market Intelligence

### 4.1 AI Signal & Validation Accuracy
- [ ] Navigate to `/dashboard` or `/ai-analysis`.
- [ ] Select an active stock (e.g., `INFY.NS`).
- [ ] Verify the AI Signal card displays:
  - **Prediction**: BUY, SELL, or HOLD.
  - **Confidence Score**: Percentage (e.g., 68%).
  - **Validation Accuracy**: Out-of-sample split metric (e.g., `Val Acc: 62.5%`).
  - **Disclaimer**: *"Educational model, not financial advice."*
- [ ] Verify that if validation accuracy is below baseline, a low confidence warning is shown.

### 4.2 Portfolio Health Audit
- [ ] Go to `/portfolio` and click **Audit Portfolio**.
- [ ] Verify that an AI health summary is generated with:
  - Diversification score (0–100).
  - Health rating (Excellent, Good, Moderate, High Risk).
  - Concrete actionable recommendations.

---

## 5. Price Alerts & Background Worker

### 5.1 Create Price Alert
- [ ] Go to `/alerts`.
- [ ] Create an alert for `TCS.NS`:
  - Condition: `ABOVE` or `BELOW`.
  - Target Price: Set near current live price.
- [ ] Verify the alert appears under **Active Alerts**.

### 5.2 Alert Trigger
- [ ] *(Requires `ENABLE_ALERT_WORKER=true` on backend)*:
  - When the market price crosses your threshold, confirm the alert status transitions to `TRIGGERED`.
  - Confirm notification indicator / badge updates in the navbar.

---

## 6. Social Trading & Weekly Challenges

### 6.1 Join Weekly Trading Challenge
- [ ] Navigate to `/challenges`.
- [ ] Click **Join Challenge** on the current active weekly challenge.
- [ ] Verify status updates to **Joined / Active Participant**.
- [ ] Verify your starting challenge balance is isolated (or linked as designed).

### 6.2 Leaderboard & Copy Trading
- [ ] Navigate to `/leaderboard`.
- [ ] Verify ranked users by ROI / total return percentage.
- [ ] Click **Follow** or **Copy Trade** on a top-performing trader.
- [ ] Execute a test trade or verify that copying rules apply according to settings.

---

## 7. Mobile Experience & Progressive Web App (PWA)

### 7.1 Responsive Mobile Layout
- [ ] Open the app on a mobile device (iOS Safari or Android Chrome) or use Chrome DevTools Device Mode (iPhone 14 / Pixel 7).
- [ ] Verify bottom navigation bar displays properly and does not overlap with screen notches / home bars.
- [ ] Verify charts scale horizontally and cards stack cleanly without horizontal overflow.

### 7.2 PWA Installation & Offline Shell
- [ ] On Chrome (Android / Desktop): Verify the **Install App** icon appears in the browser address bar or menu.
- [ ] Install the PWA to your home screen or desktop.
- [ ] Launch the app from the standalone home screen icon — verify splash icon, theme color (`#0a0f1d`), and standalone display (no browser address bar).
- [ ] Switch to airplane mode / disconnect Wi-Fi and refresh: confirm the custom offline fallback banner or cached shell loads gracefully.

---

## 8. Verification Sign-off

| Area | Tested By | Date | Status (Pass/Fail) | Notes |
|------|-----------|------|--------------------|-------|
| Auth & Sessions | | | | |
| Live Trading & Liquidations | | | | |
| Double-Spend Concurrency | | | | |
| AI Signal & Disclaimer | | | | |
| Price Alerts | | | | |
| Weekly Challenges | | | | |
| Mobile & PWA Install | | | | |
