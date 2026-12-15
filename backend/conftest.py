import os

# Provide safe mock defaults when CI runs without a .env file
os.environ.setdefault("SUPABASE_URL", "https://mock.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "mock-service-key")
os.environ.setdefault("SUPABASE_ANON_KEY", "mock-anon-key")
os.environ.setdefault("SUPABASE_JWT_SECRET", "test-jwt-secret-for-ci-only-32bytes")
os.environ.setdefault("GROQ_API_KEY", "mock-groq-key")

# Disable background workers during automated unit tests
os.environ["ENABLE_ALERT_WORKER"] = "false"
os.environ["ENABLE_PRICE_WORKER"] = "false"
os.environ["ENABLE_SIGNAL_WORKER"] = "false"
# Allow existing unit tests to execute simulated trades outside NSE/BSE hours;
# closed-market tests explicitly set ALLOW_OFFHOURS_TRADING="false".
os.environ.setdefault("ALLOW_OFFHOURS_TRADING", "true")
