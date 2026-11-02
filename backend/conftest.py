import os

# Disable background alert worker thread during automated unit tests
os.environ["ENABLE_ALERT_WORKER"] = "false"
