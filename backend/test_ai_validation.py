import yfinance as yf
import pandas as pd
import numpy as np
import unittest
from unittest.mock import MagicMock, patch
from ai_engine import train_and_predict_signal, calculate_rsi, calculate_indicators

class TestAIEngineValidation(unittest.TestCase):
    def test_train_and_predict_signal_with_validation_accuracy(self):
        # Create synthetic OHLCV data for 100 days
        dates = pd.date_range("2025-01-01", periods=100, freq="D")
        prices = 100 + np.sin(np.linspace(0, 10, 100)) * 10
        df = pd.DataFrame({
            "Open": prices,
            "High": prices + 1,
            "Low": prices - 1,
            "Close": prices,
            "Volume": 100000
        }, index=dates)

        mock_ticker = MagicMock()
        mock_ticker.history.return_value = df

        with patch("ai_engine.yf.Ticker", return_value=mock_ticker):
            result = train_and_predict_signal("TEST.NS")
            assert result["success"] is True
            assert "signal" in result
            assert "confidence" in result
            assert "validation_accuracy" in result
            assert "model_note" in result
            assert isinstance(result["validation_accuracy"], (int, float))

    def test_train_and_predict_signal_insufficient_data(self):
        mock_ticker = MagicMock()
        mock_ticker.history.return_value = pd.DataFrame()

        with patch("ai_engine.yf.Ticker", return_value=mock_ticker):
            result = train_and_predict_signal("EMPTY.NS")
            assert result["success"] is False
            assert "Insufficient" in result["error"]
            assert result["signal"] == "HOLD"
