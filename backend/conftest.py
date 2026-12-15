import os

# Disable background alert worker thread during automated unit tests
os.environ["ENABLE_ALERT_WORKER"] = "false"
# Allow existing unit tests to execute simulated trades outside NSE/BSE hours;
# closed-market tests explicitly set ALLOW_OFFHOURS_TRADING="false".
os.environ.setdefault("ALLOW_OFFHOURS_TRADING", "true")
