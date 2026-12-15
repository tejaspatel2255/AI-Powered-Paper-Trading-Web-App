import yfinance as yf
import pandas as pd
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from typing import Dict, Any

import market_data

AI_DISCLAIMER = "Educational paper trading. Not investment advice. Signals are model outputs and can be wrong."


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


def _fetch_training_history(ticker: str) -> pd.DataFrame:
    """Fetch 1y daily unadjusted history via market_data.fetch_history (respecting test mocks on ai_engine.yf.Ticker)."""
    if yf.Ticker is not market_data.yf.Ticker:
        stock = yf.Ticker(ticker)
        try:
            hist = stock.history(period="1y", auto_adjust=False)
        except TypeError:
            hist = stock.history(period="1y")
        if hist is not None and not hist.empty and 'Close' in hist.columns:
            hist = hist.dropna(subset=['Close'])
        return hist if hist is not None else pd.DataFrame()
    return market_data.fetch_history(ticker, period="1y", interval="1d")


def _build_base_rf() -> RandomForestClassifier:
    return RandomForestClassifier(
        n_estimators=100,
        max_depth=5,
        random_state=42,
        class_weight='balanced',
    )


def train_and_predict_signal(ticker: str) -> Dict[str, Any]:
    """
    Fetches 1 year of unadjusted daily historical data (auto_adjust=False),
    computes technical features, evaluates expanding-window walk-forward validation
    with a 5-day embargo, compares against majority-class baseline, fits a calibrated
    model when sample counts permit, and predicts the latest signal.
    """
    try:
        df = _fetch_training_history(ticker)

        if df.empty or len(df) < 60:
            return {
                "success": False,
                "error": f"Insufficient historical data for {ticker}. Needs at least 60 trading days.",
                "signal": "HOLD",
                "model_probability": 50.0,
                "confidence": 50.0,
                "low_confidence": True,
                "validation_accuracy": None,
                "majority_baseline": None,
                "validation_samples": 0,
                "ticker": ticker,
                "disclaimer": AI_DISCLAIMER,
            }

        df = calculate_indicators(df)

        # Labeling: Future 5-day return (Class 2: BUY > +2%, Class 0: SELL < -2%, Class 1: HOLD)
        df['Future_Close'] = df['Close'].shift(-5)
        df['Future_Return'] = (df['Future_Close'] - df['Close']) / df['Close']

        def assign_label(val):
            if pd.isna(val):
                return np.nan
            if val > 0.02:
                return 2
            elif val < -0.02:
                return 0
            else:
                return 1

        df['Target'] = df['Future_Return'].apply(assign_label)

        feature_cols = [
            'SMA_20_Ratio', 'SMA_50_Ratio', 'EMA_20_Ratio',
            'RSI', 'MACD', 'MACD_Signal', 'MACD_Hist', 'Volatility'
        ]

        df_clean = df.dropna(subset=feature_cols)

        if len(df_clean) < 30:
            return {
                "success": False,
                "error": f"Insufficient valid feature rows for {ticker} after calculation.",
                "signal": "HOLD",
                "model_probability": 50.0,
                "confidence": 50.0,
                "low_confidence": True,
                "validation_accuracy": None,
                "majority_baseline": None,
                "validation_samples": 0,
                "ticker": ticker,
                "disclaimer": AI_DISCLAIMER,
            }

        train_data = df_clean.dropna(subset=['Target'])
        predict_data = df_clean.tail(1)

        if train_data.empty:
            return {
                "success": False,
                "error": "No labeled historical data available to train model.",
                "signal": "HOLD",
                "model_probability": 50.0,
                "confidence": 50.0,
                "low_confidence": True,
                "validation_accuracy": None,
                "majority_baseline": None,
                "validation_samples": 0,
                "ticker": ticker,
                "disclaimer": AI_DISCLAIMER,
            }

        total_labeled = len(train_data)
        embargo = 5

        val_acc_val = None
        baseline_val = None
        val_samples = 0
        low_confidence_flag = False
        model_note_str = "Trained on historical technical indicators."

        # Expanding-window walk-forward validation with 5-day embargo
        min_val_start = max(20, int(total_labeled * 0.45))
        remaining = total_labeled - min_val_start
        if remaining >= 5:
            step = max(5, remaining // 4)
            all_y_true = []
            all_y_pred = []

            for val_start in range(min_val_start, total_labeled, step):
                val_end = min(total_labeled, val_start + step)
                train_end = val_start - embargo
                if train_end < 15 or (val_end - val_start) < 1:
                    continue

                train_part = train_data.iloc[:train_end]
                val_part = train_data.iloc[val_start:val_end]

                X_tr = train_part[feature_cols]
                y_tr = train_part['Target'].astype(int)
                X_val = val_part[feature_cols]
                y_val = val_part['Target'].astype(int)

                if len(y_tr.unique()) > 1 and len(y_val) > 0:
                    fold_model = _build_base_rf()
                    fold_model.fit(X_tr, y_tr)
                    fold_preds = fold_model.predict(X_val)
                    all_y_true.extend(y_val.tolist())
                    all_y_pred.extend(np.asarray(fold_preds).tolist())

            if len(all_y_true) > 0:
                val_samples = len(all_y_true)
                true_arr = np.asarray(all_y_true)
                pred_arr = np.asarray(all_y_pred)
                val_acc = float((pred_arr == true_arr).mean() * 100.0)
                val_acc_val = round(val_acc, 1)

                majority_class_pct = float(pd.Series(all_y_true).value_counts(normalize=True).max() * 100.0)
                baseline_val = round(majority_class_pct, 1)

                if val_acc <= majority_class_pct:
                    low_confidence_flag = True
                    model_note_str = (
                        f"Walk-forward accuracy ({val_acc_val}%) did not beat the majority-class baseline "
                        f"({baseline_val}%) across {val_samples} samples; defaulting to HOLD."
                    )
                else:
                    model_note_str = (
                        f"Walk-forward accuracy ({val_acc_val}%) exceeded majority baseline "
                        f"({baseline_val}%) across {val_samples} samples."
                    )

        if val_acc_val is None:
            low_confidence_flag = True
            model_note_str = "Too few historical bars for walk-forward validation; defaulting to HOLD."

        # Fit final model (with probability calibration when sample counts permit)
        X_train = train_data[feature_cols]
        y_train = train_data['Target'].astype(int)

        base_model = _build_base_rf()
        final_model = base_model
        class_counts = y_train.value_counts()
        min_cls = int(class_counts.min()) if not class_counts.empty else 0

        if len(y_train) >= 30 and len(class_counts) >= 2 and min_cls >= 3:
            cv_folds = min(3, min_cls)
            try:
                cal_model = CalibratedClassifierCV(
                    estimator=_build_base_rf(),
                    method='sigmoid',
                    cv=cv_folds,
                )
                cal_model.fit(X_train, y_train)
                final_model = cal_model
            except Exception:
                base_model.fit(X_train, y_train)
                final_model = base_model
        else:
            base_model.fit(X_train, y_train)
            final_model = base_model

        X_predict = predict_data[feature_cols]
        prediction = int(final_model.predict(X_predict)[0])
        probabilities = final_model.predict_proba(X_predict)[0]
        classes = list(getattr(final_model, "classes_", [0, 1, 2]))
        cls_idx = classes.index(prediction) if prediction in classes else int(np.argmax(probabilities))

        signal_map = {0: "SELL", 1: "HOLD", 2: "BUY"}
        predicted_signal = signal_map.get(prediction, "HOLD")
        model_prob = round(float(probabilities[cls_idx] * 100.0), 2)

        # If accuracy does not beat majority baseline (or could not be validated), return HOLD
        if low_confidence_flag:
            predicted_signal = "HOLD"

        return {
            "success": True,
            "ticker": ticker,
            "signal": predicted_signal,
            "model_probability": model_prob,
            "confidence": model_prob,  # Backward-compatible alias for model_probability
            "data_points_trained": len(train_data),
            "validation_accuracy": val_acc_val,
            "majority_baseline": baseline_val,
            "validation_samples": val_samples,
            "low_confidence": low_confidence_flag,
            "latest_close": round(float(predict_data['Close'].iloc[0]), 2),
            "latest_date": str(predict_data.index[0].date()),
            "model_note": model_note_str,
            "disclaimer": AI_DISCLAIMER,
        }

    except Exception as e:
        return {
            "success": False,
            "error": f"Error running AI Engine for {ticker}: {str(e)}",
            "signal": "HOLD",
            "model_probability": 50.0,
            "confidence": 50.0,
            "low_confidence": True,
            "validation_accuracy": None,
            "majority_baseline": None,
            "validation_samples": 0,
            "ticker": ticker,
            "disclaimer": AI_DISCLAIMER,
        }
