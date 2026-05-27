import sys
from ai_engine import train_and_predict_signal

def main():
    ticker = "RELIANCE.NS"
    print(f"Testing AI Signal Engine for {ticker}...")
    
    result = train_and_predict_signal(ticker)
    
    print("\n--- RESULTS ---")
    if result.get("success", False):
        print("[SUCCESS] AI Signal Engine ran successfully!")
        print(f"Ticker: {result['ticker']}")
        print(f"Predicted Signal: {result['signal']}")
        print(f"Confidence Level: {result['confidence']}%")
        print(f"Latest Close Price: INR {result['latest_close']:.2f}")
        print(f"Inference Date: {result['latest_date']}")
        print(f"Data Points Trained: {result['data_points_trained']}")
        sys.exit(0)
    else:
        print("[FAILURE] AI Signal Engine execution failed.")
        print(f"Error Message: {result.get('error')}")
        sys.exit(1)

if __name__ == "__main__":
    main()
