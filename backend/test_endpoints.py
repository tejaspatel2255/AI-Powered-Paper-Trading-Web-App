import os
from dotenv import load_dotenv
load_dotenv()

# Set up mock user payload
mock_user = {"sub": "848347a3-0d02-4da0-8aec-41bb01de0e9f"} # The user_id from database portfolios table

from main import get_watchlist, get_portfolio_analytics

print("\n--- Diagnostic: get_watchlist ---")
try:
    res = get_watchlist(user=mock_user)
    print("Success! Result:", res)
except Exception as e:
    import traceback
    print("Error calling get_watchlist:")
    traceback.print_exc()

print("\n--- Diagnostic: get_portfolio_analytics ---")
try:
    res = get_portfolio_analytics(user=mock_user)
    print("Success! Result keys:", res.keys())
    print("Stats:", res["stats"])
    print("Sector allocation:", res["sectorAllocation"])
    print("Best Performers:", res["bestPerformers"])
    print("Worst Performers:", res["worstPerformers"])
    print("History length:", len(res["portfolioHistory"]))
except Exception as e:
    import traceback
    print("Error calling get_portfolio_analytics:")
    traceback.print_exc()
