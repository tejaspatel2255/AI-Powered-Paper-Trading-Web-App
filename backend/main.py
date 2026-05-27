import os
from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any
import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta

from database import supabase
from auth import get_current_user
from ai_engine import train_and_predict_signal

app = FastAPI(title="AI-Powered Paper Trading API", version="1.0.0")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, replace with specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function to get current stock price securely
def get_current_price(ticker: str) -> float:
    try:
        stock = yf.Ticker(ticker)
        # Try fetching history first (fastest and most reliable)
        hist = stock.history(period="1d")
        if not hist.empty:
            return float(hist['Close'].iloc[-1])
        
        # Fallback to fast_info
        if hasattr(stock, 'fast_info') and 'last_price' in stock.fast_info:
            return float(stock.fast_info['last_price'])
            
        # Hard fallback to standard info dict
        info = stock.info
        price = info.get("regularMarketPrice") or info.get("currentPrice") or info.get("navPrice")
        if price:
            return float(price)
            
        raise ValueError(f"Could not retrieve price for {ticker}")
    except Exception as e:
        print(f"Error fetching price for {ticker}: {e}")
        # If fetch fails, try downloading directly
        try:
            df = yf.download(ticker, period="1d", progress=False)
            if not df.empty:
                return float(df['Close'].iloc[-1])
        except Exception:
            pass
        raise HTTPException(
            status_code=400, 
            detail=f"Unable to fetch market price for ticker '{ticker}'. Please verify the ticker name (e.g. RELIANCE.NS)."
        )

# Helper to normalize Indian stock tickers
def normalize_ticker(ticker: str) -> str:
    ticker = ticker.strip().upper()
    # If the user entered a popular Indian ticker without suffix, default to NSE (.NS)
    if not ("." in ticker) and ticker not in ["SPY", "AAPL", "MSFT", "GOOGL", "TSLA"]:
        return f"{ticker}.NS"
    return ticker

class TradeRequest(BaseModel):
    ticker: str
    trade_type: str = Field(..., description="Must be 'BUY' or 'SELL'")
    quantity: float = Field(..., gt=0, description="Quantity must be greater than 0")

@app.get("/")
def read_root():
    return {"status": "healthy", "service": "AI-Powered Paper Trading API"}

# 1. STOCK DATA ROUTE: Fetch real-time price + last 3 months data for Recharts
@app.get("/api/stock/{ticker}")
def get_stock_data(ticker: str):
    norm_ticker = normalize_ticker(ticker)
    try:
        stock = yf.Ticker(norm_ticker)
        # Fetch 3 months of daily data
        hist = stock.history(period="3mo")
        
        if hist.empty:
            raise HTTPException(
                status_code=404, 
                detail=f"No stock data found for ticker '{norm_ticker}'. Make sure it exists on Yahoo Finance."
            )
            
        # Get basic info
        info = {}
        try:
            # Safely fetch name
            info["longName"] = stock.info.get("longName") or stock.info.get("shortName") or norm_ticker
            info["sector"] = stock.info.get("sector") or "N/A"
            info["industry"] = stock.info.get("industry") or "N/A"
            info["summary"] = stock.info.get("longBusinessSummary") or "No business summary available."
        except Exception:
            info["longName"] = norm_ticker
            info["sector"] = "N/A"
            info["industry"] = "N/A"
            info["summary"] = "Stock details loaded directly from market feed."

        current_price = float(hist['Close'].iloc[-1])
        prev_close = float(hist['Close'].iloc[-2]) if len(hist) > 1 else current_price
        day_open = float(hist['Open'].iloc[-1])
        day_high = float(hist['High'].iloc[-1])
        day_low = float(hist['Low'].iloc[-1])
        day_volume = int(hist['Volume'].iloc[-1])
        
        price_change = current_price - prev_close
        percent_change = (price_change / prev_close) * 100

        # Format historical data for Recharts (Line/Candlestick chart)
        chart_data = []
        for index, row in hist.iterrows():
            chart_data.append({
                "date": index.strftime("%Y-%m-%d"),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"])
            })

        return {
            "ticker": norm_ticker,
            "name": info["longName"],
            "sector": info["sector"],
            "industry": info["industry"],
            "summary": info["summary"],
            "price": round(current_price, 2),
            "open": round(day_open, 2),
            "high": round(day_high, 2),
            "low": round(day_low, 2),
            "volume": day_volume,
            "change": round(price_change, 2),
            "changePercent": round(percent_change, 2),
            "chartData": chart_data
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch stock details: {str(e)}")

# 2. AI SIGNAL ENDPOINT: Train model and return Buy/Hold/Sell prediction
@app.get("/api/stock/{ticker}/signal")
def get_stock_ai_signal(ticker: str):
    norm_ticker = normalize_ticker(ticker)
    result = train_and_predict_signal(norm_ticker)
    if not result.get("success", True):
        raise HTTPException(status_code=400, detail=result.get("error", "Error calculating signal."))
    return result

# 3. GET PORTFOLIO: Retrieve current user cash, holdings, and calculate live P&L
@app.get("/api/portfolio")
def get_portfolio(user: Dict[str, Any] = Depends(get_current_user)):
    user_id = user.get("sub")
    
    # 1. Fetch user's cash balance
    portfolio_res = supabase.table("portfolios").select("*").eq("user_id", user_id).execute()
    if not portfolio_res.data:
        # If user doesn't have a portfolio in DB (e.g. database trigger failed or didn't run), create one.
        portfolio_res = supabase.table("portfolios").insert({"user_id": user_id, "cash": 1000000.00}).execute()
        if not portfolio_res.data:
            raise HTTPException(status_code=500, detail="Failed to initialize virtual trading portfolio.")
            
    portfolio = portfolio_res.data[0]
    portfolio_id = portfolio["id"]
    cash = float(portfolio["cash"])
    
    # 2. Fetch user's holdings
    holdings_res = supabase.table("holdings").select("*").eq("portfolio_id", portfolio_id).execute()
    holdings = holdings_res.data or []
    
    # 3. Calculate current market values and P&L
    updated_holdings = []
    total_invested_value = 0.0
    total_current_value = 0.0
    
    for holding in holdings:
        ticker = holding["ticker"]
        qty = float(holding["quantity"])
        avg_price = float(holding["avg_buy_price"])
        
        try:
            curr_price = get_current_price(ticker)
        except Exception:
            curr_price = avg_price # fallback to purchase price if lookup fails
            
        invested = qty * avg_price
        current_value = qty * curr_price
        pnl = current_value - invested
        pnl_percent = (pnl / invested * 100) if invested > 0 else 0.0
        
        total_invested_value += invested
        total_current_value += current_value
        
        updated_holdings.append({
            "id": holding["id"],
            "ticker": ticker,
            "quantity": qty,
            "avgBuyPrice": avg_price,
            "currentPrice": round(curr_price, 2),
            "investedValue": round(invested, 2),
            "currentValue": round(current_value, 2),
            "pnl": round(pnl, 2),
            "pnlPercent": round(pnl_percent, 2)
        })
        
    portfolio_value = cash + total_current_value
    total_pnl = portfolio_value - 1000000.00  # returns compared to initial ₹10,00,000
    total_pnl_percent = (total_pnl / 1000000.00) * 100
    
    return {
        "portfolioId": portfolio_id,
        "cash": round(cash, 2),
        "totalInvested": round(total_invested_value, 2),
        "totalCurrentValue": round(total_current_value, 2),
        "portfolioValue": round(portfolio_value, 2),
        "totalPnl": round(total_pnl, 2),
        "totalPnlPercent": round(total_pnl_percent, 2),
        "holdings": updated_holdings
    }

# 4. EXECUTE TRADE: Buy or Sell stocks at current price
@app.post("/api/trade")
def execute_trade(trade: TradeRequest, user: Dict[str, Any] = Depends(get_current_user)):
    user_id = user.get("sub")
    norm_ticker = normalize_ticker(trade.ticker)
    trade_type = trade.trade_type.strip().upper()
    qty = trade.quantity
    
    if trade_type not in ["BUY", "SELL"]:
        raise HTTPException(status_code=400, detail="Invalid trade_type. Must be 'BUY' or 'SELL'.")
        
    # Get current stock price
    price = get_current_price(norm_ticker)
    total_cost = price * qty
    
    # 1. Fetch user portfolio
    portfolio_res = supabase.table("portfolios").select("*").eq("user_id", user_id).execute()
    if not portfolio_res.data:
        raise HTTPException(status_code=404, detail="Portfolio not found for current user.")
        
    portfolio = portfolio_res.data[0]
    portfolio_id = portfolio["id"]
    cash = float(portfolio["cash"])
    
    # 2. Check holding if any
    holding_res = supabase.table("holdings").select("*").eq("portfolio_id", portfolio_id).eq("ticker", norm_ticker).execute()
    holding = holding_res.data[0] if holding_res.data else None
    
    if trade_type == "BUY":
        if cash < total_cost:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient virtual cash. Required: ₹{total_cost:,.2f}, Available: ₹{cash:,.2f}"
            )
            
        new_cash = cash - total_cost
        
        # Recalculate average buy price if already holding, otherwise insert
        if holding:
            curr_qty = float(holding["quantity"])
            curr_avg = float(holding["avg_buy_price"])
            new_qty = curr_qty + qty
            new_avg = ((curr_qty * curr_avg) + total_cost) / new_qty
            
            supabase.table("holdings").update({
                "quantity": new_qty,
                "avg_buy_price": new_avg,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", holding["id"]).execute()
        else:
            supabase.table("holdings").insert({
                "portfolio_id": portfolio_id,
                "ticker": norm_ticker,
                "quantity": qty,
                "avg_buy_price": price
            }).execute()
            
    elif trade_type == "SELL":
        if not holding or float(holding["quantity"]) < qty:
            held_qty = float(holding["quantity"]) if holding else 0.0
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient stock quantity. You own {held_qty} shares of {norm_ticker}, but attempted to sell {qty}."
            )
            
        new_cash = cash + total_cost
        curr_qty = float(holding["quantity"])
        new_qty = curr_qty - qty
        
        if new_qty == 0:
            # Delete holding if all shares sold
            supabase.table("holdings").delete().eq("id", holding["id"]).execute()
        else:
            supabase.table("holdings").update({
                "quantity": new_qty,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", holding["id"]).execute()
            
    # 3. Update Portfolio Cash
    supabase.table("portfolios").update({"cash": new_cash}).eq("id", portfolio_id).execute()
    
    # 4. Record Trade Log
    supabase.table("trades").insert({
        "portfolio_id": portfolio_id,
        "ticker": norm_ticker,
        "trade_type": trade_type,
        "quantity": qty,
        "price": price
    }).execute()
    
    return {
        "success": True,
        "message": f"Successfully executed {trade_type} of {qty} shares of {norm_ticker} at ₹{price:,.2f}",
        "ticker": norm_ticker,
        "tradeType": trade_type,
        "quantity": qty,
        "price": price,
        "total": round(total_cost, 2),
        "remainingCash": round(new_cash, 2)
    }

# 5. TRADE HISTORY: Fetch past transactions
@app.get("/api/trades", response_model=List[Dict[str, Any]])
def get_trade_history(user: Dict[str, Any] = Depends(get_current_user)):
    user_id = user.get("sub")
    
    # Fetch portfolio
    portfolio_res = supabase.table("portfolios").select("id").eq("user_id", user_id).execute()
    if not portfolio_res.data:
        return []
        
    portfolio_id = portfolio_res.data[0]["id"]
    
    # Fetch trades sorted by timestamp descending
    trades_res = supabase.table("trades").select("*").eq("portfolio_id", portfolio_id).order("timestamp", desc=True).execute()
    return trades_res.data or []

# 6. LEADERBOARD: Fetch global user rankings
@app.get("/api/leaderboard")
def get_leaderboard():
    try:
        # Fetch all profiles
        profiles_res = supabase.table("profiles").select("id, username").execute()
        profiles = {p["id"]: p["username"] for p in profiles_res.data} if profiles_res.data else {}
        
        # Fetch all portfolios
        portfolios_res = supabase.table("portfolios").select("id, user_id, cash").execute()
        portfolios = portfolios_res.data or []
        
        leaderboard_data = []
        
        # Fetch all holdings in one query to optimize API requests
        holdings_res = supabase.table("holdings").select("portfolio_id, ticker, quantity").execute()
        all_holdings = holdings_res.data or []
        
        # Group holdings by portfolio_id
        portfolio_holdings = {}
        for h in all_holdings:
            p_id = h["portfolio_id"]
            if p_id not in portfolio_holdings:
                portfolio_holdings[p_id] = []
            portfolio_holdings[p_id].append(h)
            
        # Get unique tickers to batch fetch prices from Yahoo Finance
        unique_tickers = list(set([h["ticker"] for h in all_holdings]))
        
        # Fetch prices for all tickers in parallel/batch
        current_prices = {}
        if unique_tickers:
            try:
                # Use yfinance download to get latest price for all tickers in one go
                data = yf.download(unique_tickers, period="1d", interval="1m", progress=False)
                if not data.empty:
                    # Depending on whether 1 or multiple tickers are fetched, the columns differ
                    if len(unique_tickers) == 1:
                        ticker = unique_tickers[0]
                        current_prices[ticker] = float(data['Close'].iloc[-1])
                    else:
                        for ticker in unique_tickers:
                            current_prices[ticker] = float(data['Close'][ticker].iloc[-1])
            except Exception as ex:
                print(f"Batch price download failed, falling back to sequential: {ex}")
                
            # If any ticker was missed, fetch sequentially
            for ticker in unique_tickers:
                if ticker not in current_prices or pd.isna(current_prices[ticker]):
                    try:
                        current_prices[ticker] = get_current_price(ticker)
                    except Exception:
                        current_prices[ticker] = 0.0
                        
        for portfolio in portfolios:
            p_id = portfolio["id"]
            user_id = portfolio["user_id"]
            cash = float(portfolio["cash"])
            
            # Calculate holdings value
            holdings_value = 0.0
            holdings_list = portfolio_holdings.get(p_id, [])
            for h in holdings_list:
                ticker = h["ticker"]
                qty = float(h["quantity"])
                price = current_prices.get(ticker, 0.0)
                holdings_value += qty * price
                
            total_value = cash + holdings_value
            # Percentage return compared to the initial ₹10,00,000 virtual cash
            return_pct = ((total_value - 1000000.00) / 1000000.00) * 100
            
            username = profiles.get(user_id) or "Anonymous Trader"
            
            leaderboard_data.append({
                "username": username,
                "portfolioValue": round(total_value, 2),
                "totalReturnPercent": round(return_pct, 2),
                "cash": round(cash, 2),
                "holdingsValue": round(holdings_value, 2)
            })
            
        # Sort leaderboard by return percent descending
        leaderboard_data.sort(key=lambda x: x["totalReturnPercent"], reverse=True)
        
        # Add rank
        for idx, entry in enumerate(leaderboard_data):
            entry["rank"] = idx + 1
            
        return leaderboard_data[:50]  # Return top 50 users
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate leaderboard: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    # Read port from env or default to 8000
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
