import yfinance as yf
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from typing import Dict, Any

def calculate_rsi(series: pd.Series, period: int = 14) -> pd.Series:
    """Calculates the Relative Strength Index (RSI) for a series."""
    delta = series.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    
    # Use exponential moving average for smoothing
    avg_gain = gain.ewm(com=period - 1, adjust=False).mean()
    avg_loss = loss.ewm(com=period - 1, adjust=False).mean()
    
    rs = avg_gain / (avg_loss + 1e-9)
    rsi = 100 - (100 / (1 + rs))
    return rsi

def calculate_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """Performs feature engineering on OHLCV data."""
    df = df.copy()
    close = df['Close']
    
    # Simple Moving Averages
    df['SMA_20'] = close.rolling(window=20).mean()
    df['SMA_50'] = close.rolling(window=50).mean()
    
    # Ratios (Scale-invariant features are better for machine learning)
    df['SMA_20_Ratio'] = close / (df['SMA_20'] + 1e-9)
    df['SMA_50_Ratio'] = close / (df['SMA_50'] + 1e-9)
    
    # Exponential Moving Average
    df['EMA_20'] = close.ewm(span=20, adjust=False).mean()
    df['EMA_20_Ratio'] = close / (df['EMA_20'] + 1e-9)
    
    # RSI
    df['RSI'] = calculate_rsi(close, 14)
    
    # MACD
    ema_12 = close.ewm(span=12, adjust=False).mean()
    ema_26 = close.ewm(span=26, adjust=False).mean()
    df['MACD'] = ema_12 - ema_26
    df['MACD_Signal'] = df['MACD'].ewm(span=9, adjust=False).mean()
    df['MACD_Hist'] = df['MACD'] - df['MACD_Signal']
    
    # Daily Returns and Volatility
    df['Return'] = close.pct_change()
    df['Volatility'] = df['Return'].rolling(window=10).std()
    
    return df

def train_and_predict_signal(ticker: str) -> Dict[str, Any]:
    """
    Downloads 1 year of daily historical data for a ticker,
    calculates features, trains a Random Forest Classifier on historical trades,
    and predicts the BUY/HOLD/SELL signal for the latest day.
    """
    try:
        # Fetch 1 year of data to have a solid 6 months of training samples after indicator warm-up
        stock = yf.Ticker(ticker)
        df = stock.history(period="1y")
        
        if df.empty or len(df) < 60:
            return {
                "success": False,
                "error": f"Insufficient historical data for {ticker}. Needs at least 60 trading days.",
                "signal": "HOLD",
                "confidence": 50.0,
                "ticker": ticker
            }
            
        # Calculate technical indicators
        df = calculate_indicators(df)
        
        # Labeling: Future 5-day return
        # Class 2: BUY (Return > +2%)
        # Class 0: SELL (Return < -2%)
        # Class 1: HOLD (In between)
        df['Future_Close'] = df['Close'].shift(-5)
        df['Future_Return'] = (df['Future_Close'] - df['Close']) / df['Close']
        
        def assign_label(val):
            if pd.isna(val):
                return np.nan
            if val > 0.02:
                return 2  # BUY
            elif val < -0.02:
                return 0  # SELL
            else:
                return 1  # HOLD
                
        df['Target'] = df['Future_Return'].apply(assign_label)
        
        # Features to train on
        feature_cols = [
            'SMA_20_Ratio', 'SMA_50_Ratio', 'EMA_20_Ratio', 
            'RSI', 'MACD', 'MACD_Signal', 'MACD_Hist', 'Volatility'
        ]
        
        # Drop rows with NaN in features
        df_clean = df.dropna(subset=feature_cols)
        
        if len(df_clean) < 30:
            return {
                "success": False,
                "error": f"Insufficient valid feature rows for {ticker} after calculation.",
                "signal": "HOLD",
                "confidence": 50.0,
                "ticker": ticker
            }
            
        # Split into training set (where target is known) and prediction set (latest day, where target is future)
        train_data = df_clean.dropna(subset=['Target'])
        predict_data = df_clean.tail(1)
        
        if train_data.empty:
            return {
                "success": False,
                "error": "No labeled historical data available to train model.",
                "signal": "HOLD",
                "confidence": 50.0,
                "ticker": ticker
            }
            
        X_train = train_data[feature_cols]
        y_train = train_data['Target'].astype(int)
        
        # Train Random Forest Classifier
        model = RandomForestClassifier(
            n_estimators=100, 
            max_depth=5, 
            random_state=42,
            class_weight='balanced'
        )
        model.fit(X_train, y_train)
        
        # Predict on latest day
        X_predict = predict_data[feature_cols]
        
        prediction = model.predict(X_predict)[0]
        probabilities = model.predict_proba(X_predict)[0]
        
        signal_map = {0: "SELL", 1: "HOLD", 2: "BUY"}
        predicted_signal = signal_map[prediction]
        confidence = float(probabilities[prediction] * 100)
        
        return {
            "success": True,
            "ticker": ticker,
            "signal": predicted_signal,
            "confidence": round(confidence, 2),
            "data_points_trained": len(train_data),
            "latest_close": round(float(predict_data['Close'].iloc[0]), 2),
            "latest_date": str(predict_data.index[0].date())
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": f"Error running AI Engine for {ticker}: {str(e)}",
            "signal": "HOLD",
            "confidence": 50.0,
            "ticker": ticker
        }
