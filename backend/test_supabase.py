import os
from dotenv import load_dotenv
from supabase import create_client

# Load environment
load_dotenv()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

print(f"Supabase URL: {supabase_url}")
if not supabase_url or not supabase_key:
    print("Error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing from .env!")
    exit(1)

supabase = create_client(supabase_url, supabase_key)

print("\n--- Testing Watchlist Table ---")
try:
    res = supabase.table("watchlist").select("*").limit(1).execute()
    print("Success! Watchlist table exists.")
    print("Data:", res.data)
except Exception as e:
    print("Error querying watchlist table:")
    print(e)

print("\n--- Testing Portfolios Table ---")
try:
    res = supabase.table("portfolios").select("*").limit(1).execute()
    print("Success! Portfolios table exists.")
    print("Data:", res.data)
except Exception as e:
    print("Error querying portfolios table:")
    print(e)
