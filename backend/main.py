import os
from fastapi import FastAPI, Depends, HTTPException, Header, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any
import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta, date
import requests
import jwt
from groq import Groq
from threading import Thread
import time

from database import supabase
from auth import get_current_user
from ai_engine import train_and_predict_signal

app = FastAPI(title="StockSensei API", version="1.0.0")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Groq client
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


# Pydantic models for new features
class AlertRequest(BaseModel):
    ticker: str
    company_name: str
    target_price: float
    condition: str

class JournalRequest(BaseModel):
    trade_id: str = None
    ticker: str
    trade_type: str
    entry_text: str
    emotion: str

# New JWT token extraction dependency
def get_user_id(authorization: str = Header(...)) -> str:
    try:
        token = authorization.replace("Bearer ", "").strip()
        payload = jwt.decode(
            token,
            options={"verify_signature": False}
        )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Token error: {str(e)}")

# Helper function to get current stock price securely
def get_current_price(ticker: str) -> float:
    try:
        stock = yf.Ticker(ticker)
        # Try fetching history first (fastest and most reliable). Use 5d to bypass weekends/holidays.
        hist = stock.history(period="5d")
        if not hist.empty:
            val = hist['Close'].dropna()
            if not val.empty and not pd.isna(val.iloc[-1]):
                return float(val.iloc[-1])
        
        # Fallback to fast_info
        if hasattr(stock, 'fast_info') and 'last_price' in stock.fast_info:
            price = float(stock.fast_info['last_price'])
            if not pd.isna(price):
                return price
            
        # Hard fallback to standard info dict
        info = stock.info
        price = info.get("regularMarketPrice") or info.get("currentPrice") or info.get("navPrice")
        if price and not pd.isna(price):
            return float(price)
            
        raise ValueError(f"Could not retrieve price for {ticker}")
    except Exception as e:
        print(f"Error fetching price for {ticker}: {e}")
        # If fetch fails, try downloading directly
        try:
            df = yf.download(ticker, period="5d", progress=False)
            if not df.empty:
                val = df['Close'].dropna()
                if not val.empty and not pd.isna(val.iloc[-1]):
                    return float(val.iloc[-1])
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
    return {"status": "healthy", "service": "StockSensei API"}

# 1. STOCK DATA ROUTE: Fetch real-time price + historical chart data based on period
@app.get("/api/stock/{ticker}")
def get_stock_data(ticker: str, period: str = "3mo"):
    norm_ticker = normalize_ticker(ticker)
    try:
        stock = yf.Ticker(norm_ticker)
        
        # Map incoming period parameter to yfinance period and interval
        yf_period = "3mo"
        yf_interval = "1d"
        
        p = period.lower().strip()
        if p in ["current_day", "today", "current day"]:
            yf_period = "1d"
            yf_interval = "1m"
        elif p in ["1d", "1day", "1 day"]:
            yf_period = "1d"
            yf_interval = "5m"
        elif p in ["1wk", "1w", "1week", "1 week"]:
            yf_period = "5d"
            yf_interval = "15m"
        elif p in ["1mo", "1m", "1month", "1 month"]:
            yf_period = "1mo"
            yf_interval = "1d"
        elif p in ["3mo", "3m", "3month", "3 month"]:
            yf_period = "3mo"
            yf_interval = "1d"
        elif p in ["6mo", "6m", "6month", "6 month"]:
            yf_period = "6mo"
            yf_interval = "1d"

        # Fetch chart data
        hist = stock.history(period=yf_period, interval=yf_interval)
        hist = hist.dropna(subset=['Close'])
        
        # Defensive fallback if the requested period/interval returns no data (e.g. weekend/holiday)
        if hist.empty and yf_period == "1d":
            yf_period = "5d"
            yf_interval = "15m"
            hist = stock.history(period=yf_period, interval=yf_interval)
            hist = hist.dropna(subset=['Close'])
            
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
            info["summary"] = stock.info.get("longBusinessSummary")
        except Exception:
            info["longName"] = norm_ticker
            info["sector"] = "N/A"
            info["industry"] = "N/A"
            info["summary"] = None

        # Fallback descriptions for popular Indian tickers
        fallback_summaries = {
            "RELIANCE.NS": "Reliance Industries Limited is an Indian multinational conglomerate headquartered in Mumbai. Its businesses include hydrocarbon exploration and production, petroleum refining and marketing, petrochemicals, advanced materials and composites, renewables (solar and hydrogen), retail, telecommunications, and digital services.",
            "TCS.NS": "Tata Consultancy Services Limited (TCS) is an Indian multinational information technology (IT) services and consulting company headquartered in Mumbai. A part of the Tata Group, TCS is one of the largest IT services brands worldwide, offering cognitive business operations, consulting, and digital transformation services.",
            "INFY.NS": "Infosys Limited is an Indian multinational information technology company that provides business consulting, information technology, and outsourcing services. Headquartered in Bengaluru, Infosys helps enterprises navigate their digital transformation journeys through AI-powered core solutions.",
            "HDFCBANK.NS": "HDFC Bank Limited is India's leading private sector bank and was among the first to receive an 'in principle' approval from the Reserve Bank of India (RBI) to set up a private sector bank. Headquartered in Mumbai, it offers a diverse range of financial products and services including retail banking, wholesale banking, and treasury operations.",
            "TATAMOTORS.NS": "Tata Motors Limited is a leading global automobile manufacturer of cars, utility vehicles, buses, trucks, and defense vehicles. As part of the Tata Group, the company is pioneering electric mobility solutions in India and owns the iconic Jaguar Land Rover (JLR) business."
        }

        # Apply fallback if summary is empty or default error string
        clean_ticker_key = norm_ticker.upper()
        if not info.get("summary") or info["summary"] == "No business summary available." or info["summary"] == "Stock details loaded directly from market feed.":
            if clean_ticker_key in fallback_summaries:
                info["summary"] = fallback_summaries[clean_ticker_key]
            else:
                info["summary"] = f"{info.get('longName', norm_ticker)} is a publicly traded entity listed on the market. Company profile, detailed operations, and historical management records are fetched dynamically from financial data feeds. Standard business profile description will populate here when yfinance feed updates."

        # Fetch daily stats independently (so they represent daily figures correctly)
        daily_hist = stock.history(period="5d", interval="1d")
        daily_hist = daily_hist.dropna(subset=['Close'])
        
        if not daily_hist.empty:
            current_price = float(daily_hist['Close'].iloc[-1])
            prev_close = float(daily_hist['Close'].iloc[-2]) if len(daily_hist) > 1 else current_price
            day_open = float(daily_hist['Open'].iloc[-1])
            day_high = float(daily_hist['High'].iloc[-1])
            day_low = float(daily_hist['Low'].iloc[-1])
            day_volume = int(daily_hist['Volume'].iloc[-1])
        else:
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
                "date": index.strftime("%Y-%m-%d %H:%M:%S"),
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
def get_portfolio(user_id: str = Depends(get_user_id)):
    # 1. Fetch user's cash balance
    portfolio_res = supabase.table("portfolios").select("*").eq("user_id", user_id).execute()
    if not portfolio_res.data:
        # If user doesn't have a portfolio in DB, create one.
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
def execute_trade(trade: TradeRequest, user_id: str = Depends(get_user_id)):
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
    trade_res = supabase.table("trades").insert({
        "portfolio_id": portfolio_id,
        "ticker": norm_ticker,
        "trade_type": trade_type,
        "quantity": qty,
        "price": price
    }).execute()
    
    trade_data = trade_res.data[0] if trade_res.data else {}

    # ========================================================
    # COPY TRADING EXECUTION
    # ========================================================
    try:
        followers = supabase.table("copy_trading")\
            .select("follower_id")\
            .eq("leader_id", user_id)\
            .eq("is_active", True)\
            .execute().data or []
            
        for follower in followers:
            try:
                fid = follower["follower_id"]
                # Get follower's portfolio
                fp = supabase.table("portfolios")\
                    .select("*").eq("user_id", fid).execute().data
                if not fp:
                    continue
                f_portfolio = fp[0]
                fpid = f_portfolio["id"]
                follower_cash = float(f_portfolio["cash"])
                
                # Scale the trade proportionally
                # Follower copies same number of shares if they can afford it
                # If not, copy as many as they can afford
                if trade_type == "BUY":
                    cost = qty * price
                    if follower_cash >= cost:
                        copy_qty = qty
                    elif follower_cash >= price:
                        copy_qty = int(follower_cash // price)
                    else:
                        continue  # Can't afford even 1 share, skip
                    
                    # Execute copy buy trade
                    new_cash = follower_cash - (copy_qty * price)
                    supabase.table("portfolios")\
                        .update({"cash": new_cash})\
                        .eq("id", fpid).execute()
                    
                    # Upsert into holdings
                    existing = supabase.table("holdings")\
                        .select("*").eq("portfolio_id", fpid)\
                        .eq("ticker", norm_ticker).execute().data
                    if existing:
                        old_qty = float(existing[0]["quantity"])
                        old_avg = float(existing[0]["avg_buy_price"])
                        new_qty = old_qty + copy_qty
                        new_avg = ((old_qty * old_avg) + (copy_qty * price)) / new_qty
                        supabase.table("holdings")\
                            .update({
                                "quantity": new_qty, 
                                "avg_buy_price": new_avg,
                                "updated_at": datetime.utcnow().isoformat()
                            })\
                            .eq("id", existing[0]["id"]).execute()
                    else:
                        supabase.table("holdings").insert({
                            "portfolio_id": fpid,
                            "ticker": norm_ticker,
                            "quantity": copy_qty, 
                            "avg_buy_price": price
                        }).execute()
                    
                    # Log copy trade in trades table
                    supabase.table("trades").insert({
                        "portfolio_id": fpid,
                        "ticker": norm_ticker,
                        "trade_type": "BUY",
                        "quantity": copy_qty,
                        "price": price
                    }).execute()
                    
                    # Send in-app notification to follower
                    supabase.table("notifications").insert({
                        "user_id": fid,
                        "title": f"🔄 Copy Trade: BUY {norm_ticker}",
                        "message": f"Auto-copied a BUY of {copy_qty} shares of {norm_ticker} at ₹{price} from a trader you follow",
                        "type": "info",
                        "is_read": False
                    }).execute()
                
                elif trade_type == "SELL":
                    existing = supabase.table("holdings")\
                        .select("*").eq("portfolio_id", fpid)\
                        .eq("ticker", norm_ticker).execute().data
                    if not existing:
                        continue
                    hold_qty = float(existing[0]["quantity"])
                    copy_qty = min(qty, hold_qty)
                    if copy_qty <= 0:
                        continue
                    
                    proceeds = copy_qty * price
                    new_cash = follower_cash + proceeds
                    supabase.table("portfolios")\
                        .update({"cash": new_cash})\
                        .eq("id", fpid).execute()
                    
                    new_qty = hold_qty - copy_qty
                    if new_qty == 0:
                        supabase.table("holdings")\
                            .delete().eq("id", existing[0]["id"]).execute()
                    else:
                        supabase.table("holdings")\
                            .update({
                                "quantity": new_qty,
                                "updated_at": datetime.utcnow().isoformat()
                            })\
                            .eq("id", existing[0]["id"]).execute()
                    
                    # Log copy trade
                    supabase.table("trades").insert({
                        "portfolio_id": fpid,
                        "ticker": norm_ticker,
                        "trade_type": "SELL",
                        "quantity": copy_qty,
                        "price": price
                    }).execute()
                    
                    # Notify follower
                    supabase.table("notifications").insert({
                        "user_id": fid,
                        "title": f"🔄 Copy Trade: SELL {norm_ticker}",
                        "message": f"Auto-copied a SELL of {copy_qty} shares of {norm_ticker} at ₹{price} from a trader you follow",
                        "type": "info",
                        "is_read": False
                    }).execute()
            except Exception as follower_err:
                print(f"Copy trade failed for follower: {follower_err}")
                continue
    except Exception as copy_err:
        print(f"Copy trade lookup failed: {copy_err}")
    
    return {
        "success": True,
        "message": f"Successfully executed {trade_type} of {qty} shares of {norm_ticker} at ₹{price:,.2f}",
        "trade_id": trade_data.get("id"),
        "ticker": norm_ticker,
        "tradeType": trade_type,
        "quantity": qty,
        "price": price,
        "total": round(total_cost, 2),
        "remainingCash": round(new_cash, 2)
    }

# 5. TRADE HISTORY: Fetch past transactions
@app.get("/api/trades", response_model=List[Dict[str, Any]])
def get_trade_history(user_id: str = Depends(get_user_id)):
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
                data = yf.download(unique_tickers, period="1d", interval="1m", progress=False)
                if not data.empty:
                    if len(unique_tickers) == 1:
                        ticker = unique_tickers[0]
                        current_prices[ticker] = float(data['Close'].iloc[-1])
                    else:
                        for ticker in unique_tickers:
                            current_prices[ticker] = float(data['Close'][ticker].iloc[-1])
            except Exception as ex:
                print(f"Batch price download failed, falling back to sequential: {ex}")
                
            for ticker in unique_tickers:
                if ticker not in current_prices or pd.isna(current_prices[ticker]):
                    try:
                        current_prices[ticker] = get_current_price(ticker)
                    except Exception:
                        current_prices[ticker] = 0.0

        # Fetch active follower counts for leaderboard entries
        followers_counts = {}
        try:
            followers_res = supabase.table("copy_trading").select("leader_id").eq("is_active", True).execute()
            followers_data = followers_res.data or []
            for f in followers_data:
                l_id = f["leader_id"]
                followers_counts[l_id] = followers_counts.get(l_id, 0) + 1
        except Exception as e:
            print(f"Warning: copy_trading table not initialized or query failed: {e}")
                        
        for portfolio in portfolios:
            p_id = portfolio["id"]
            u_id = portfolio["user_id"]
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
            
            username = profiles.get(u_id) or "Anonymous Trader"
            followers_cnt = followers_counts.get(u_id, 0)
            
            leaderboard_data.append({
                "id": u_id,
                "username": username,
                "portfolioValue": round(total_value, 2),
                "totalReturnPercent": round(return_pct, 2),
                "cash": round(cash, 2),
                "holdingsValue": round(holdings_value, 2),
                "followersCount": followers_cnt
            })
            
        leaderboard_data.sort(key=lambda x: x["totalReturnPercent"], reverse=True)
        
        for idx, entry in enumerate(leaderboard_data):
            entry["rank"] = idx + 1
            
        return leaderboard_data[:50]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate leaderboard: {str(e)}")

# ========================================================
# WATCHLIST & NEWS & ANALYTICS FEATURES
# ========================================================

class WatchlistRequest(BaseModel):
    ticker: str
    company_name: str = ""

def generate_signal(ticker: str):
    return train_and_predict_signal(ticker)

# 1. STOCK NEWS: Fetch top 5 news articles using NewsAPI
@app.get("/api/news/{ticker}")
def get_stock_news(ticker: str):
    clean_ticker = ticker.upper().replace(".NS", "").replace(".BO", "")
    news_api_key = os.getenv("NEWS_API_KEY")
    
    if not news_api_key or news_api_key.strip() == "":
        return []
        
    try:
        url = f"https://newsapi.org/v2/everything?q={clean_ticker}+stock+NSE+India&sortBy=publishedAt&pageSize=5&apiKey={news_api_key}"
        response = requests.get(url, timeout=5)
        if response.status_code != 200:
            return []
            
        data = response.json()
        articles = data.get("articles", [])
        
        result = []
        for a in articles[:5]:
            result.append({
                "title": a.get("title"),
                "source_name": a.get("source", {}).get("name", "Unknown"),
                "published_at": a.get("publishedAt"),
                "url": a.get("url"),
                "description": a.get("description")
            })
        return result
    except Exception as e:
        print(f"Error fetching news for {ticker}: {e}")
        return []

# 2. WATCHLIST: Add ticker
@app.post("/api/watchlist")
def add_to_watchlist(req: WatchlistRequest, user_id: str = Depends(get_user_id)):
    norm_ticker = normalize_ticker(req.ticker)
    company_name = req.company_name
    if not company_name:
        try:
            stock = yf.Ticker(norm_ticker)
            company_name = stock.info.get("longName") or stock.info.get("shortName") or norm_ticker
        except Exception:
            company_name = norm_ticker
            
    try:
        supabase.table("watchlist").upsert(
            {"user_id": user_id, "ticker": norm_ticker, "company_name": company_name},
            on_conflict="user_id,ticker"
        ).execute()
        return {"message": "Added to watchlist"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add to watchlist: {str(e)}")

# 3. WATCHLIST: Remove ticker
@app.delete("/api/watchlist/{ticker}")
def remove_from_watchlist(ticker: str, user_id: str = Depends(get_user_id)):
    norm_ticker = normalize_ticker(ticker)
    try:
        supabase.table("watchlist").delete().eq("user_id", user_id).eq("ticker", norm_ticker).execute()
        return {"message": "Removed from watchlist"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to remove from watchlist: {str(e)}")

# 4. WATCHLIST: Get all watchlist items with live prices and signals
@app.get("/api/watchlist")
async def get_watchlist(user_id: str = Depends(get_user_id)):
    try:
        result = supabase.table("watchlist").select("*").eq("user_id", user_id).execute()
        items = result.data if result.data else []
        if len(items) == 0:
            return []

        tickers = [item["ticker"] for item in items]
        current_prices = {}
        change_percents = {}
        
        # Batch download live prices with socket timeout protection
        import socket
        original_timeout = socket.getdefaulttimeout()
        try:
            socket.setdefaulttimeout(5.0)
            price_data = yf.download(tickers, period="1d", interval="1m", progress=False)
            if not price_data.empty:
                for ticker in tickers:
                    try:
                        if len(tickers) == 1:
                            hist_clean = price_data['Close'].dropna()
                            open_clean = price_data['Open'].dropna()
                        else:
                            hist_clean = price_data['Close'][ticker].dropna()
                            open_clean = price_data['Open'][ticker].dropna()
                            
                        if not hist_clean.empty:
                            current_prices[ticker] = float(hist_clean.iloc[-1])
                            prev_close = float(open_clean.iloc[0]) if not open_clean.empty else float(hist_clean.iloc[0])
                            change_percents[ticker] = ((current_prices[ticker] - prev_close) / prev_close * 100) if prev_close != 0 else 0
                    except Exception:
                        pass
        except Exception as ex:
            print(f"Watchlist live price fetch failed or timed out: {ex}")
        finally:
            socket.setdefaulttimeout(original_timeout)
            
        enriched = []
        for item in items:
            ticker = item["ticker"]
            current_price = current_prices.get(ticker, 0.0)
            change_pct = change_percents.get(ticker, 0.0)
            
            # Fetch AI Signal with socket timeout protection
            signal = "HOLD"
            original_timeout_sig = socket.getdefaulttimeout()
            try:
                socket.setdefaulttimeout(3.0)
                signal_result = generate_signal(ticker)
                signal = signal_result.get("signal", "HOLD")
            except Exception:
                pass
            finally:
                socket.setdefaulttimeout(original_timeout_sig)
                
            enriched.append({
                "ticker": ticker,
                "company_name": item.get("company_name", ticker),
                "current_price": round(current_price, 2),
                "change_percent": round(change_pct, 2),
                "signal": signal,
                "added_at": item.get("added_at", "")
            })
        return enriched
    except Exception as route_err:
        print(f"Error in get_watchlist route: {route_err}")
        return []

# 5. PORTFOLIO ANALYTICS: Compute allocations, stats, performances, and value histories
@app.get("/api/analytics")
def get_portfolio_analytics(user_id: str = Depends(get_user_id)):
    try:
        # Fetch cash balance
        portfolio_res = supabase.table("portfolios").select("*").eq("user_id", user_id).execute()
        portfolio = portfolio_res.data[0] if portfolio_res.data else None
        
        cash = 1000000.00
        holdings = []
        trades = []
        
        if portfolio:
            portfolio_id = portfolio["id"]
            cash = float(portfolio["cash"])
            
            holdings_res = supabase.table("holdings").select("*").eq("portfolio_id", portfolio_id).execute()
            holdings = holdings_res.data if holdings_res.data else []
            
            trades_res = supabase.table("trades").select("*").eq("portfolio_id", portfolio_id).execute()
            trades = trades_res.data if trades_res.data else []

        # If both are empty, immediately return the safe default response:
        if len(holdings) == 0 and len(trades) == 0:
            return {
                "sector_allocation": [],
                "top_gainers_losers": [],
                "trading_stats": {
                    "total_trades": 0,
                    "win_rate_percent": 0,
                    "best_trade": None,
                    "worst_trade": None
                },
                "portfolio_value_over_time": [
                    {"date": str(date.today()), "value": 1000000}
                ]
            }
        
        portfolio_id = portfolio["id"]

        # 1. Sector Allocation
        sector_allocation = {}
        total_holdings_value = 0.0
        holdings_list = []
        
        holdings_tickers = [h["ticker"] for h in holdings]
        current_prices = {}
        
        if holdings_tickers:
            try:
                price_data = yf.download(holdings_tickers, period="5d", progress=False)
                for ticker in holdings_tickers:
                    try:
                        if len(holdings_tickers) == 1:
                            hist_clean = price_data['Close'].dropna()
                        else:
                            hist_clean = price_data['Close'][ticker].dropna()
                        if not hist_clean.empty:
                            current_prices[ticker] = float(hist_clean.iloc[-1])
                        else:
                            current_prices[ticker] = get_current_price(ticker)
                    except Exception:
                        current_prices[ticker] = get_current_price(ticker)
            except Exception:
                for ticker in holdings_tickers:
                    try:
                        current_prices[ticker] = get_current_price(ticker)
                    except Exception:
                        current_prices[ticker] = 0.0
                        
        for h in holdings:
            ticker = h["ticker"]
            qty = float(h["quantity"])
            avg_buy = float(h["avg_buy_price"])
            
            curr_price = current_prices.get(ticker, avg_buy)
            if curr_price == 0.0:
                curr_price = avg_buy
                
            try:
                stock_info = yf.Ticker(ticker).info
                sector = stock_info.get("sector") or "Other"
            except Exception:
                sector = "Other"
                
            curr_value = qty * curr_price
            total_holdings_value += curr_value
            
            gain_loss_pct = ((curr_price - avg_buy) / avg_buy * 100) if avg_buy > 0 else 0.0
            
            holdings_list.append({
                "ticker": ticker,
                "gain_loss_percent": gain_loss_pct,
                "current_value": curr_value,
                "sector": sector
            })
            
            sector_allocation[sector] = sector_allocation.get(sector, 0.0) + curr_value
            
        sector_data = []
        for sector, val in sector_allocation.items():
            pct = (val / total_holdings_value * 100) if total_holdings_value > 0 else 0.0
            sector_data.append({
                "sector": sector,
                "value": round(val, 2),
                "percentage": round(pct, 2)
            })
            
        # 2. Top Gainers & Losers
        gainers = [h for h in holdings_list if h["gain_loss_percent"] >= 0]
        losers = [h for h in holdings_list if h["gain_loss_percent"] < 0]
        
        gainers_sorted = sorted(gainers, key=lambda x: x["gain_loss_percent"], reverse=True)[:5]
        losers_sorted = sorted(losers, key=lambda x: x["gain_loss_percent"])[:5]
        
        top_gainers_losers = []
        for g in gainers_sorted:
            top_gainers_losers.append({
                "ticker": g["ticker"],
                "gain_loss_percent": round(g["gain_loss_percent"], 2),
                "type": "gainer"
            })
        for l in losers_sorted:
            top_gainers_losers.append({
                "ticker": l["ticker"],
                "gain_loss_percent": round(l["gain_loss_percent"], 2),
                "type": "loser"
            })
            
        # 3. Trading Stats
        total_trades = len(trades)
        trading_stats = {
            "total_trades": total_trades,
            "win_rate_percent": 0.0,
            "best_trade": None,
            "worst_trade": None
        }
        
        try:
            chronological_trades = []
            for t in trades:
                try:
                    t_date = datetime.fromisoformat(t["timestamp"].replace("Z", "+00:00")).date()
                    chronological_trades.append({
                        "date": t_date,
                        "quantity": float(t["quantity"]),
                        "price": float(t["price"]),
                        "trade_type": t["trade_type"],
                        "ticker": t["ticker"]
                    })
                except Exception:
                    continue
                    
            chronological_trades.sort(key=lambda x: x["date"])
            
            portfolio_state = {}
            closed_positions = []
            
            for t in chronological_trades:
                ticker = t["ticker"]
                qty = t["quantity"]
                price = t["price"]
                trade_type = t["trade_type"]
                
                if trade_type == "BUY":
                    state = portfolio_state.get(ticker, {"qty": 0.0, "total_cost": 0.0})
                    state["qty"] += qty
                    state["total_cost"] += qty * price
                    portfolio_state[ticker] = state
                elif trade_type == "SELL":
                    state = portfolio_state.get(ticker, {"qty": 0.0, "total_cost": 0.0})
                    if state["qty"] > 0:
                        avg_buy = state["total_cost"] / state["qty"]
                        pnl_pct = ((price - avg_buy) / avg_buy * 100) if avg_buy > 0 else 0.0
                        closed_positions.append({
                            "ticker": ticker,
                            "pnl_percent": pnl_pct
                        })
                        new_qty = max(0.0, state["qty"] - qty)
                        state["qty"] = new_qty
                        state["total_cost"] = new_qty * avg_buy
                        portfolio_state[ticker] = state
                        
            win_rate = 0.0
            best_trade = None
            worst_trade = None
            
            if closed_positions:
                wins = [p for p in closed_positions if p["pnl_percent"] > 0]
                win_rate = (len(wins) / len(closed_positions)) * 100
                
                best_p = max(closed_positions, key=lambda x: x["pnl_percent"])
                worst_p = min(closed_positions, key=lambda x: x["pnl_percent"])
                
                best_trade = {"ticker": best_p["ticker"], "gain_percent": round(best_p["pnl_percent"], 2)}
                worst_trade = {"ticker": worst_p["ticker"], "loss_percent": round(worst_p["pnl_percent"], 2)}
                
            trading_stats = {
                "total_trades": total_trades,
                "win_rate_percent": round(win_rate, 2),
                "best_trade": best_trade,
                "worst_trade": worst_trade
            }
        except Exception as ts_err:
            print(f"Failed to calculate trade stats: {ts_err}")
        
        # 4. Portfolio Value Over Time
        portfolio_value_over_time = []
        try:
            profile_res = supabase.table("profiles").select("created_at").eq("id", user_id).execute()
            if profile_res.data:
                created_at_str = profile_res.data[0]["created_at"]
                start_date = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).date()
            else:
                start_date = (datetime.utcnow() - timedelta(days=30)).date()
                
            today = datetime.utcnow().date()
            date_list = []
            curr_d = start_date
            while curr_d <= today:
                date_list.append(curr_d)
                curr_d += timedelta(days=1)
                
            unique_trade_tickers = list(set([t["ticker"] for t in trades]))
            hist_data = pd.DataFrame()
            if unique_trade_tickers:
                try:
                    start_fetch = start_date - timedelta(days=5)
                    hist_data = yf.download(unique_trade_tickers, start=start_fetch.isoformat(), progress=False)
                except Exception as ex:
                    print(f"Failed to download hist data: {ex}")
                    
            fallback_prices = {}
            for ticker in unique_trade_tickers:
                try:
                    fallback_prices[ticker] = get_current_price(ticker)
                except Exception:
                    fallback_prices[ticker] = 0.0
                    
            def get_hist_price_for_date(h_df, t_sym, d_val, fallback):
                try:
                    if h_df.empty:
                        return fallback
                    d_str_val = d_val.isoformat()
                    
                    if d_str_val in h_df.index.strftime("%Y-%m-%d"):
                        row = h_df.loc[d_str_val]
                        if 'Close' in row:
                            if isinstance(row['Close'], pd.Series) or hasattr(row['Close'], 'get'):
                                val = row['Close'].get(t_sym)
                            else:
                                val = row['Close']
                            if isinstance(val, pd.Series):
                                val = val.iloc[-1]
                            if val is not None and not pd.isna(val):
                                return float(val)
                                
                    past_dates = h_df.index[h_df.index.strftime("%Y-%m-%d") <= d_str_val]
                    if not past_dates.empty:
                        nearest_date = past_dates[-1]
                        row = h_df.loc[nearest_date]
                        if 'Close' in row:
                            if isinstance(row['Close'], pd.Series) or hasattr(row['Close'], 'get'):
                                val = row['Close'].get(t_sym)
                            else:
                                val = row['Close']
                            if isinstance(val, pd.Series):
                                val = val.iloc[-1]
                            if val is not None and not pd.isna(val):
                                return float(val)
                except Exception as ex:
                    print(f"Error parsing hist price for {t_sym} on {d_val}: {ex}")
                return fallback
 
            current_cash = 1000000.00
            current_holdings = {}
            trade_idx = 0
            
            for d in date_list:
                while trade_idx < len(chronological_trades) and chronological_trades[trade_idx]["date"] <= d:
                    trade = chronological_trades[trade_idx]
                    t_qty = trade["quantity"]
                    t_price = trade["price"]
                    t_type = trade["trade_type"]
                    t_ticker = trade["ticker"]
                    
                    if t_type == "BUY":
                        current_cash -= t_qty * t_price
                        current_holdings[t_ticker] = current_holdings.get(t_ticker, 0.0) + t_qty
                    elif t_type == "SELL":
                        current_cash += t_qty * t_price
                        current_holdings[t_ticker] = max(0.0, current_holdings.get(t_ticker, 0.0) - t_qty)
                        
                    trade_idx += 1
                    
                holdings_value = 0.0
                for ticker, qty in current_holdings.items():
                    if qty > 0:
                        price = get_hist_price_for_date(hist_data, ticker, d, fallback_prices.get(ticker, 0.0))
                        holdings_value += qty * price
                        
                portfolio_value_over_time.append({
                    "date": d.isoformat(),
                    "value": round(current_cash + holdings_value, 2)
                })
                
            if portfolio_value_over_time:
                portfolio_value_over_time[-1]["value"] = round(cash + total_holdings_value, 2)
        except Exception as pot_err:
            print(f"Failed to calculate portfolio progression: {pot_err}")
            today_str = datetime.utcnow().date().isoformat()
            portfolio_value_over_time = [
                { "date": today_str, "value": round(cash + total_holdings_value, 2) }
            ]
            
        return {
            "sector_allocation": sector_data,
            "top_gainers_losers": top_gainers_losers,
            "trading_stats": trading_stats,
            "portfolio_value_over_time": portfolio_value_over_time
        }
    except Exception as e:
        print(f"Error in get_portfolio_analytics: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate analytics data: {str(e)}")

# ========================================================
# PHASE 2 ADDED ENDPOINTS
# ========================================================

# 1. AI SIGNAL EXPLAINER
@app.get("/api/signal/explain/{ticker}")
def get_signal_explanation(ticker: str):
    norm_ticker = normalize_ticker(ticker)
    try:
        # Step 1 — Calculate 5 technical indicators from yfinance data
        # Fetch 6 months OHLCV
        df = yf.download(norm_ticker, period="6mo", progress=False)
        if df.empty:
            raise HTTPException(status_code=404, detail="No stock data found for indicators")
        
        # Flatten MultiIndex columns if present
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = df.columns.get_level_values(0)

        # 1. RSI (14-day):
        delta = df["Close"].diff()
        gain = delta.clip(lower=0).rolling(14).mean()
        loss = -delta.clip(upper=0).rolling(14).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))
        rsi_value = round(float(rsi.iloc[-1]), 2)
        rsi_label = ("Oversold" if rsi_value < 30 
                     else "Overbought" if rsi_value > 70 
                     else "Neutral")
        rsi_sentiment = ("bullish" if rsi_value < 30 
                         else "bearish" if rsi_value > 70 
                         else "neutral")

        # 2. MACD:
        ema12 = df["Close"].ewm(span=12).mean()
        ema26 = df["Close"].ewm(span=26).mean()
        macd = ema12 - ema26
        signal_line = macd.ewm(span=9).mean()
        macd_value = round(float(macd.iloc[-1]), 2)
        macd_signal_val = round(float(signal_line.iloc[-1]), 2)
        macd_label = ("Bullish crossover" if macd_value > macd_signal_val 
                      else "Bearish crossover")
        macd_sentiment = ("bullish" if macd_value > macd_signal_val 
                          else "bearish")

        # 3. Moving Averages:
        ma20 = round(float(df["Close"].rolling(20).mean().iloc[-1]), 2)
        ma50 = round(float(df["Close"].rolling(50).mean().iloc[-1]), 2)
        current_price = round(float(df["Close"].iloc[-1]), 2)
        if current_price > ma20 and current_price > ma50:
            ma_label = "Price above MA20 & MA50 (bullish)"
            ma_sentiment = "bullish"
        elif current_price < ma20 and current_price < ma50:
            ma_label = "Price below MA20 & MA50 (bearish)"
            ma_sentiment = "bearish"
        else:
            ma_label = "Mixed MA signals"
            ma_sentiment = "neutral"

        # 4. Volume Trend:
        avg_vol = float(df["Volume"].rolling(20).mean().iloc[-1])
        last_vol = float(df["Volume"].iloc[-1])
        vol_ratio = round(last_vol / avg_vol, 2) if avg_vol > 0 else 1.0
        vol_label = ("High volume (strong move)" if vol_ratio > 1.5 
                     else "Normal volume")
        vol_sentiment = "bullish" if vol_ratio > 1.5 else "neutral"

        # 5. Price Momentum (5-day):
        momentum = round(
            float((df["Close"].iloc[-1] - df["Close"].iloc[-6]) 
            / df["Close"].iloc[-6] * 100), 2
        )
        momentum_label = ("Positive momentum" if momentum > 0 
                          else "Negative momentum")
        momentum_sentiment = "bullish" if momentum > 0 else "bearish"

        # Step 2 — Get existing AI signal:
        result = generate_signal(norm_ticker)
        signal = result.get("signal", "HOLD")
        confidence = result.get("confidence", 50.0)

        # Step 3 — Generate explanation using Groq:
        groq_prompt = f"""You are a professional stock market analyst for Indian markets (NSE/BSE).
A Random Forest AI model analyzed {norm_ticker} and gave a {signal} signal with {confidence}% confidence.

Here are the technical indicators:
- RSI (14): {rsi_value} — {rsi_label}
- MACD: {macd_value} vs Signal {macd_signal_val} — {macd_label}
- Moving Averages: Price ₹{current_price}, MA20 ₹{ma20}, MA50 ₹{ma50} — {ma_label}
- Volume: {vol_ratio}x average — {vol_label}
- 5-Day Momentum: {momentum}% — {momentum_label}

Write a 2-3 sentence explanation in plain English (no jargon) that a beginner Indian investor can understand. Explain WHY the AI gave a {signal} signal based on these indicators. Be specific, mention the actual numbers. Keep it under 60 words. Do not use bullet points. Do not start with "The AI" — start directly with the insight."""

        try:
            groq_response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": groq_prompt}],
                max_tokens=120,
                temperature=0.4
            )
            summary = groq_response.choices[0].message.content.strip()
        except Exception as groq_err:
            print(f"Groq API call failed: {groq_err}")
            summary = (f"The AI issued a {signal} signal with {confidence}% confidence "
                       f"based on RSI at {rsi_value} ({rsi_label}), "
                       f"MACD showing {macd_label.lower()}, and "
                       f"price momentum of {momentum}% over 5 days.")

        # Dynamically define interpretations based on values/sentiments
        # RSI
        if rsi_sentiment == "bullish":
            rsi_interpretation = "RSI below 30 suggests the stock is oversold and may reverse upward soon"
        elif rsi_sentiment == "bearish":
            rsi_interpretation = "RSI above 70 suggests the stock is overbought and may reverse downward soon"
        else:
            rsi_interpretation = "RSI is in the neutral range, showing no extreme overbought or oversold conditions"

        # MACD
        if macd_sentiment == "bullish":
            macd_interpretation = "MACD line crossed above signal line, indicating upward momentum is building"
        else:
            macd_interpretation = "MACD line crossed below signal line, indicating downward momentum is building"

        # MAs
        if ma_sentiment == "bullish":
            ma_interpretation = "Stock is trading above both moving averages confirming an uptrend"
        elif ma_sentiment == "bearish":
            ma_interpretation = "Stock is trading below both moving averages confirming a downtrend"
        else:
            ma_interpretation = "Stock price is between its key moving averages, indicating consolidation"

        # Volume
        if vol_sentiment == "bullish":
            vol_interpretation = "Above-average volume confirms the strength of the current price move"
        else:
            vol_interpretation = "Volume is in the normal range, indicating steady or quiet trading"

        # Momentum
        if momentum_sentiment == "bullish":
            momentum_interpretation = f"Price has risen {momentum}% in the last 5 trading days showing short-term strength"
        else:
            momentum_interpretation = f"Price has fallen {abs(momentum)}% in the last 5 trading days showing short-term weakness"

        # Step 4 — Return JSON
        return {
            "signal": signal,
            "confidence": confidence,
            "summary": summary,
            "indicators": [
                {
                    "name": "RSI (14)",
                    "value": str(rsi_value),
                    "label": rsi_label,
                    "interpretation": rsi_interpretation,
                    "sentiment": rsi_sentiment
                },
                {
                    "name": "MACD",
                    "value": f"{macd_value} > {macd_signal_val}" if macd_value > macd_signal_val else f"{macd_value} <= {macd_signal_val}",
                    "label": macd_label,
                    "interpretation": macd_interpretation,
                    "sentiment": macd_sentiment
                },
                {
                    "name": "Moving Averages",
                    "value": f"₹{current_price} > MA20 ₹{ma20} & MA50 ₹{ma50}" if current_price > ma20 and current_price > ma50 else (f"₹{current_price} < MA20 ₹{ma20} & MA50 ₹{ma50}" if current_price < ma20 and current_price < ma50 else f"₹{current_price} between MA20 ₹{ma20} & MA50 ₹{ma50}"),
                    "label": "Price above MA20 & MA50" if current_price > ma20 and current_price > ma50 else ("Price below MA20 & MA50" if current_price < ma20 and current_price < ma50 else "Mixed MA signals"),
                    "interpretation": ma_interpretation,
                    "sentiment": ma_sentiment
                },
                {
                    "name": "Volume",
                    "value": f"{vol_ratio}x average",
                    "label": vol_label,
                    "interpretation": vol_interpretation,
                    "sentiment": vol_sentiment
                },
                {
                    "name": "5-Day Momentum",
                    "value": f"+{momentum}%" if momentum >= 0 else f"{momentum}%",
                    "label": momentum_label,
                    "interpretation": momentum_interpretation,
                    "sentiment": momentum_sentiment
                }
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate signal explanation: {str(e)}")

# 2. PRICE ALERTS ROUTES
@app.post("/api/alerts")
def create_alert(req: AlertRequest, user_id: str = Depends(get_user_id)):
    if req.condition not in ["above", "below"]:
        raise HTTPException(status_code=400, detail="Condition must be 'above' or 'below'")
    norm_ticker = normalize_ticker(req.ticker)
    try:
        res = supabase.table("price_alerts").insert({
            "user_id": user_id,
            "ticker": norm_ticker,
            "company_name": req.company_name,
            "target_price": req.target_price,
            "condition": req.condition,
            "is_triggered": False
        }).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create alert")
        return {"message": "Alert created", "alert_id": res.data[0]["id"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/alerts")
def get_alerts(user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("price_alerts")\
            .select("id, ticker, company_name, target_price, condition, created_at")\
            .eq("user_id", user_id)\
            .eq("is_triggered", False)\
            .execute()
        return res.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.delete("/api/alerts/{alert_id}")
def delete_alert(alert_id: str, user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("price_alerts").delete().eq("id", alert_id).eq("user_id", user_id).execute()
        return {"message": "Alert deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# 3. TRADING JOURNAL ROUTES
@app.post("/api/journal")
def create_journal_entry(req: JournalRequest, user_id: str = Depends(get_user_id)):
    if req.trade_type not in ["BUY", "SELL"]:
        raise HTTPException(status_code=400, detail="Trade type must be 'BUY' or 'SELL'")
    if req.emotion not in ['Confident','FOMO','Greedy','Fearful','Neutral','Excited','Anxious']:
        raise HTTPException(status_code=400, detail="Invalid emotion value")
    norm_ticker = normalize_ticker(req.ticker)
    try:
        res = supabase.table("journal_entries").insert({
            "user_id": user_id,
            "trade_id": req.trade_id if req.trade_id else None,
            "ticker": norm_ticker,
            "trade_type": req.trade_type,
            "entry_text": req.entry_text,
            "emotion": req.emotion
        }).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to save journal entry")
        return {"message": "Saved", "entry_id": res.data[0]["id"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/journal")
def get_journal_entries(user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("journal_entries")\
            .select("id, ticker, trade_type, entry_text, emotion, created_at")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .execute()
        return res.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.delete("/api/journal/{entry_id}")
def delete_journal_entry(entry_id: str, user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("journal_entries").delete().eq("id", entry_id).eq("user_id", user_id).execute()
        return {"message": "Deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ========================================================
# 4. IN-APP NOTIFICATIONS ROUTES
# ========================================================

@app.get("/api/notifications")
def get_notifications(user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("notifications")\
            .select("id, title, message, type, is_read, created_at")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .limit(20)\
            .execute()
        return res.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.patch("/api/notifications/read")
def mark_all_notifications_as_read(user_id: str = Depends(get_user_id)):
    try:
        supabase.table("notifications")\
            .update({"is_read": True})\
            .eq("user_id", user_id)\
            .eq("is_read", False)\
            .execute()
        return {"message": "All marked as read"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.delete("/api/notifications/{notification_id}")
def delete_notification(notification_id: str, user_id: str = Depends(get_user_id)):
    try:
        supabase.table("notifications")\
            .delete()\
            .eq("id", notification_id)\
            .eq("user_id", user_id)\
            .execute()
        return {"message": "Deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# ========================================================
# PHASE 3 ENDPOINTS
# ========================================================

# FEATURE 1: GET SHARE CARD DATA
@app.get("/api/portfolio/sharecard")
def get_portfolio_sharecard(user_id: str = Depends(get_user_id)):
    try:
        # Fetch profile
        profile_res = supabase.table("profiles").select("*").eq("id", user_id).execute()
        full_name = "Anonymous Trader"
        if profile_res.data:
            full_name = profile_res.data[0].get("full_name") or profile_res.data[0].get("username") or "Anonymous Trader"
            
        # Fetch portfolio
        portfolio_res = supabase.table("portfolios").select("*").eq("user_id", user_id).execute()
        if not portfolio_res.data:
            return {
                "full_name": full_name,
                "total_value": 1000000.00,
                "total_return_percent": 0.0,
                "total_profit_loss": 0.0,
                "best_holding": None,
                "worst_holding": None,
                "total_trades": 0,
                "generated_at": datetime.utcnow().strftime("%d %b %Y")
            }
            
        portfolio = portfolio_res.data[0]
        portfolio_id = portfolio["id"]
        cash = float(portfolio["cash"])
        
        # Fetch holdings
        holdings_res = supabase.table("holdings").select("*").eq("portfolio_id", portfolio_id).execute()
        holdings = holdings_res.data or []
        
        # Fetch trades count
        trades_res = supabase.table("trades").select("id", count="exact").eq("portfolio_id", portfolio_id).execute()
        total_trades = trades_res.count if hasattr(trades_res, 'count') and trades_res.count is not None else len(trades_res.data or [])
        
        best_holding = None
        worst_holding = None
        total_holdings_value = 0.0
        
        if holdings:
            tickers = [h["ticker"] for h in holdings]
            current_prices = {}
            try:
                # Batch fetch prices
                price_data = yf.download(tickers, period="1d", interval="1m", progress=False)
                if not price_data.empty:
                    for ticker in tickers:
                        try:
                            if len(tickers) == 1:
                                hist_clean = price_data['Close'].dropna()
                            else:
                                hist_clean = price_data['Close'][ticker].dropna()
                            if not hist_clean.empty:
                                current_prices[ticker] = float(hist_clean.iloc[-1])
                        except Exception:
                            pass
            except Exception:
                pass
                
            holdings_gains = []
            for h in holdings:
                ticker = h["ticker"]
                qty = float(h["quantity"])
                avg_buy = float(h["avg_buy_price"])
                
                curr_price = current_prices.get(ticker)
                if curr_price is None:
                    try:
                        curr_price = get_current_price(ticker)
                    except Exception:
                        curr_price = avg_buy
                        
                current_value = qty * curr_price
                total_holdings_value += current_value
                
                gain_percent = ((curr_price - avg_buy) / avg_buy * 100) if avg_buy > 0 else 0.0
                holdings_gains.append({
                    "ticker": ticker,
                    "gain_percent": round(gain_percent, 2)
                })
                
            if holdings_gains:
                holdings_gains.sort(key=lambda x: x["gain_percent"])
                worst_holding = holdings_gains[0]
                best_holding = holdings_gains[-1]
                
        total_value = cash + total_holdings_value
        total_profit_loss = total_value - 1000000.00
        total_return_percent = (total_profit_loss / 1000000.00) * 100
        
        return {
            "full_name": full_name,
            "total_value": round(total_value, 2),
            "total_return_percent": round(total_return_percent, 2),
            "total_profit_loss": round(total_profit_loss, 2),
            "best_holding": best_holding,
            "worst_holding": worst_holding,
            "total_trades": total_trades,
            "generated_at": datetime.utcnow().strftime("%d %b %Y")
        }
    except Exception as e:
        print(f"Error in sharecard route: {e}")
        return {
            "full_name": "Trader",
            "total_value": 1000000.00,
            "total_return_percent": 0.0,
            "total_profit_loss": 0.0,
            "best_holding": None,
            "worst_holding": None,
            "total_trades": 0,
            "generated_at": datetime.utcnow().strftime("%d %b %Y")
        }

# FEATURE 2: ONBOARDING ROUTES
@app.get("/api/onboarding/status")
def get_onboarding_status(user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("profiles").select("onboarding_completed").eq("id", user_id).execute()
        if res.data:
            completed = res.data[0].get("onboarding_completed", False)
            return { "completed": bool(completed) }
        return { "completed": False }
    except Exception as e:
        print(f"Error checking onboarding status: {e}")
        return { "completed": False }

@app.patch("/api/onboarding/complete")
def complete_onboarding(user_id: str = Depends(get_user_id)):
    try:
        supabase.table("profiles").update({"onboarding_completed": True}).eq("id", user_id).execute()
        return { "message": "Onboarding completed" }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update onboarding status: {str(e)}")

# FEATURE 3: COPY TRADING ROUTES
@app.post("/api/copy-trading/follow/{leader_id}")
def follow_leader(leader_id: str, user_id: str = Depends(get_user_id)):
    if leader_id == user_id:
        raise HTTPException(status_code=400, detail="You cannot follow yourself")
    try:
        supabase.table("copy_trading").upsert({
            "follower_id": user_id,
            "leader_id": leader_id,
            "is_active": True
        }, on_conflict="follower_id,leader_id").execute()
        return { "message": "Now copying trades from this trader" }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.delete("/api/copy-trading/unfollow/{leader_id}")
def unfollow_leader(leader_id: str, user_id: str = Depends(get_user_id)):
    try:
        supabase.table("copy_trading").delete().eq("follower_id", user_id).eq("leader_id", leader_id).execute()
        return { "message": "Stopped copying this trader" }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/copy-trading/following")
def get_following(user_id: str = Depends(get_user_id)):
    try:
        res = supabase.table("copy_trading").select("*").eq("follower_id", user_id).execute()
        records = res.data or []
        if not records:
            return []
            
        leader_ids = [r["leader_id"] for r in records]
        
        # Fetch leader profiles
        profiles_res = supabase.table("profiles").select("id, full_name, username").in_("id", leader_ids).execute()
        profiles_map = {p["id"]: (p.get("full_name") or p.get("username") or "Trader") for p in (profiles_res.data or [])}
        
        # Fetch leader portfolios
        portfolios_res = supabase.table("portfolios").select("user_id, cash, id").in_("user_id", leader_ids).execute()
        portfolios_map = {}
        portfolio_ids = []
        for p in (portfolios_res.data or []):
            portfolios_map[p["user_id"]] = p
            portfolio_ids.append(p["id"])
            
        # Fetch holdings of all leaders to calculate total value
        holdings_map = {}
        if portfolio_ids:
            holdings_res = supabase.table("holdings").select("portfolio_id, ticker, quantity").in_("portfolio_id", portfolio_ids).execute()
            for h in (holdings_res.data or []):
                p_id = h["portfolio_id"]
                if p_id not in holdings_map:
                    holdings_map[p_id] = []
                holdings_map[p_id].append(h)
                
        # Fetch prices of leader tickers in batch to get actual return percent
        unique_tickers = list(set([h["ticker"] for holdings in holdings_map.values() for h in holdings]))
        current_prices = {}
        if unique_tickers:
            try:
                price_data = yf.download(unique_tickers, period="1d", interval="1m", progress=False)
                if not price_data.empty:
                    for ticker in unique_tickers:
                        try:
                            if len(unique_tickers) == 1:
                                hist_clean = price_data['Close'].dropna()
                            else:
                                hist_clean = price_data['Close'][ticker].dropna()
                            if not hist_clean.empty:
                                current_prices[ticker] = float(hist_clean.iloc[-1])
                        except Exception:
                            pass
            except Exception:
                pass
            for ticker in unique_tickers:
                if ticker not in current_prices:
                    try:
                        current_prices[ticker] = get_current_price(ticker)
                    except Exception:
                        current_prices[ticker] = 0.0
                        
        following_list = []
        for r in records:
            leader_id = r["leader_id"]
            full_name = profiles_map.get(leader_id, "Anonymous Trader")
            portfolio_info = portfolios_map.get(leader_id)
            
            total_value = 1000000.00
            cash = 1000000.00
            if portfolio_info:
                cash = float(portfolio_info["cash"])
                p_id = portfolio_info["id"]
                holdings_val = 0.0
                for h in holdings_map.get(p_id, []):
                    ticker = h["ticker"]
                    qty = float(h["quantity"])
                    price = current_prices.get(ticker, 0.0)
                    holdings_val += qty * price
                total_value = cash + holdings_val
                
            return_percent = ((total_value - 1000000.00) / 1000000.00) * 100
            
            following_list.append({
                "leader_id": leader_id,
                "full_name": full_name,
                "return_percent": round(return_percent, 2),
                "total_value": round(total_value, 2),
                "is_active": r.get("is_active", True),
                "followed_since": r.get("created_at", "")
            })
        return following_list
    except Exception as e:
        print(f"Error in following list: {e}")
        return []

@app.get("/api/copy-trading/followers-count/{user_id}")
def get_followers_count(user_id: str):
    try:
        res = supabase.table("copy_trading").select("id", count="exact").eq("leader_id", user_id).eq("is_active", True).execute()
        count = res.count if hasattr(res, 'count') and res.count is not None else len(res.data or [])
        return { "followers": count }
    except Exception as e:
        print(f"Error in followers count: {e}")
        return { "followers": 0 }

# ========================================================
# BACKGROUND ALERT CHECKER SERVICE
# ========================================================

def check_price_alerts():
    try:
        print(f"Running alert check at {datetime.now()}")
        result = supabase.table("price_alerts")\
            .select("*")\
            .eq("is_triggered", False).execute()
        alerts = result.data if result.data else []
        if not alerts:
            return
        tickers = list(set([a["ticker"] for a in alerts]))
        price_data = yf.download(tickers, period="1d", 
                                 interval="1m", progress=False)
        triggered_count = 0
        for alert in alerts:
            try:
                ticker = alert["ticker"]
                if len(tickers) == 1:
                    current_price = float(
                        price_data["Close"].iloc[-1])
                else:
                    current_price = float(
                        price_data["Close"][ticker].iloc[-1])
                target = float(alert["target_price"])
                condition = alert["condition"]
                triggered = (
                    (condition == "above" and current_price >= target)
                    or
                    (condition == "below" and current_price <= target)
                )
                if triggered:
                    # Update status to triggered
                    supabase.table("price_alerts")\
                        .update({
                            "is_triggered": True,
                            "triggered_at": datetime.now().isoformat()
                        })\
                        .eq("id", alert["id"]).execute()
                    
                    # Insert in-app notification
                    supabase.table("notifications").insert({
                        "user_id": alert["user_id"],
                        "title": f"🔔 Price Alert: {ticker}",
                        "message": f"{ticker} has gone {condition} your target of ₹{target}. Current price: ₹{current_price}",
                        "type": "alert",
                        "is_read": False
                    }).execute()
                    print(f"In-app notification saved for user {alert['user_id']}")
                    triggered_count += 1
            except Exception as e:
                print(f"Alert check error for {alert.get('ticker')}: {e}")
                continue
        print(f"Alert check done. {triggered_count} triggered.")
    except Exception as e:
        print(f"Alert checker crashed: {e}")

def run_alert_checker():
    while True:
        check_price_alerts()
        time.sleep(900)

# Start background alert checker thread
Thread(target=run_alert_checker, daemon=True).start()

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
