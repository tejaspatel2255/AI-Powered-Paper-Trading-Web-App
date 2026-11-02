import os
import sys
import inspect
from datetime import datetime
from unittest.mock import MagicMock, patch
import pandas as pd
import pytest
from fastapi import HTTPException

# Ensure backend directory is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Provide mock environment before importing main or database
os.environ.setdefault("SUPABASE_URL", "https://mock.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "mock-service-key")
os.environ.setdefault("GROQ_API_KEY", "mock-groq-key")
os.environ["ENABLE_ALERT_WORKER"] = "false"

import market_data
from market_data import IST, get_market_status, fetch_history
import main


def test_market_status_open_session():
    """Monday at 10:00 AM IST -> open session"""
    mon_open = datetime(2026, 11, 2, 10, 0, 0, tzinfo=IST)
    status = get_market_status(mon_open)
    assert status["open"] is True
    assert status["session"] == "open"
    assert "+05:30" in status["now_ist"]


def test_market_status_closed_session():
    """Monday at 16:00 PM IST -> closed session"""
    mon_closed = datetime(2026, 11, 2, 16, 0, 0, tzinfo=IST)
    status = get_market_status(mon_closed)
    assert status["open"] is False
    assert status["session"] == "closed"
    assert "+05:30" in status["now_ist"]


def test_market_status_weekend_session():
    """Saturday at 11:00 AM IST -> weekend session"""
    sat_weekend = datetime(2026, 11, 7, 11, 0, 0, tzinfo=IST)
    status = get_market_status(sat_weekend)
    assert status["open"] is False
    assert status["session"] == "weekend"
    assert "+05:30" in status["now_ist"]


def test_fetch_history_passes_auto_adjust_false():
    """fetch_history must call yfinance with auto_adjust=False for real traded prices"""
    mock_df = pd.DataFrame(
        {"Close": [100.0, 105.0], "Open": [99.0, 101.0], "High": [106.0, 107.0], "Low": [98.0, 100.0], "Volume": [1000, 2000]},
        index=pd.date_range("2026-11-02 09:15", periods=2, freq="1D", tz=IST)
    )
    with patch.object(market_data.yf, "Ticker") as mock_ticker:
        mock_instance = MagicMock()
        mock_instance.history.return_value = mock_df
        mock_ticker.return_value = mock_instance

        df = fetch_history("RELIANCE.NS", "1mo", "1d")
        mock_instance.history.assert_called_once_with(period="1mo", interval="1d", auto_adjust=False)
        assert len(df) == 2


def test_stock_endpoint_response_fields_and_ist_dates():
    """GET /api/stock/{ticker} contains as_of, market_status, is_stale, data_source, and IST dates"""
    dates = pd.date_range("2026-11-02 09:15", periods=3, freq="1D", tz=IST)
    mock_df = pd.DataFrame(
        {
            "Open": [1000.0, 1010.0, 1020.0],
            "High": [1020.0, 1030.0, 1040.0],
            "Low": [990.0, 1000.0, 1010.0],
            "Close": [1010.0, 1020.0, 1030.0],
            "Volume": [50000, 60000, 70000]
        },
        index=dates
    )

    with patch.object(main.market_data, "fetch_history", return_value=mock_df):
        with patch.object(main, "get_cached", return_value=None):
            with patch.object(main.yf, "Ticker") as mock_ticker:
                mock_t = MagicMock()
                mock_t.info = {"shortName": "Test Stock", "sector": "Technology", "industry": "Software"}
                mock_ticker.return_value = mock_t

                data = main.get_stock_data("TESTSTOCK.NS", "1d")

                assert "as_of" in data
                assert "market_status" in data
                assert "is_stale" in data
                assert data["data_source"] == "yahoo_finance"
                assert len(data["chartData"]) == 3

                # Dates must have IST offset +05:30
                for bar in data["chartData"]:
                    assert "+05:30" in bar["date"]


def test_stock_endpoint_503_when_no_cache_and_market_fails():
    """When fetch_history fails and no cache exists, raise 503"""
    with patch.object(main.market_data, "fetch_history", side_effect=Exception("Connection timed out")):
        with patch.object(main, "get_cached", return_value=None):
            with patch.object(main, "get_cached_raw", return_value=None):
                with pytest.raises(HTTPException) as excinfo:
                    main.get_stock_data("UNCACHED.NS", "1d")
                assert excinfo.value.status_code == 503
                assert "Market data temporarily unavailable" in excinfo.value.detail


def test_stock_endpoint_returns_stale_cache_on_failure():
    """When fetch_history fails but an expired cache exists, return it with is_stale=True"""
    stale_payload = {
        "ticker": "STALE.NS",
        "name": "Stale Corp",
        "price": 500.0,
        "chartData": [{"date": "2026-11-01T15:30:00+05:30", "close": 500.0}],
        "is_stale": False,
        "as_of": "2026-11-01T15:30:00+05:30"
    }

    with patch.object(main.market_data, "fetch_history", side_effect=Exception("Exchange down")):
        with patch.object(main, "get_cached", return_value=None):
            with patch.object(main, "get_cached_raw", return_value=stale_payload):
                data = main.get_stock_data("STALE.NS", "1d")
                assert data["is_stale"] is True
                assert "stale_reason" in data


def test_no_synthetic_or_fake_prices_in_code():
    """Inspect source code of get_stock_data and get_current_price for fake prices or np.random"""
    stock_data_source = inspect.getsource(main.get_stock_data)
    current_price_source = inspect.getsource(main.get_current_price)

    assert "np.random" not in stock_data_source, "Found np.random in get_stock_data"
    assert "FALLBACK_PRICES" not in stock_data_source, "Found FALLBACK_PRICES in get_stock_data"
    assert "FALLBACK_PRICES" not in current_price_source, "Found FALLBACK_PRICES in get_current_price"
