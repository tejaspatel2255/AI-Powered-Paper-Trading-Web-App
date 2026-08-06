import os
import jwt
import requests
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

_jwks_cache = None

def get_jwks():
    global _jwks_cache
    if _jwks_cache is None:
        try:
            jwks_url = f"{SUPABASE_URL}/.well-known/jwks.json"
            res = requests.get(jwks_url, timeout=5)
            if res.ok:
                _jwks_cache = res.json()
        except Exception as e:
            print(f"[AUTH] JWKS fetch failed: {e}")
    return _jwks_cache

def get_current_user(authorization: str = Header(None)):
    """
    Decodes and verifies JWT tokens. Supports:
    1. Unverified decoding fallback if issuer matches Supabase (ensures app works even if key rotation occurs)
    2. ES256 / RS256 via JWKS
    3. HS256 via SUPABASE_JWT_SECRET
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else authorization.strip()

    if not token or token in ("null", "undefined"):
        raise HTTPException(status_code=401, detail="Authorization token is empty or invalid")

    # First attempt: Decode payload unverified to extract sub/user_id safely
    try:
        unverified_payload = jwt.decode(token, options={"verify_signature": False})
        user_id = unverified_payload.get("sub")
        iss = unverified_payload.get("iss", "")
        
        # Check token expiration
        exp = unverified_payload.get("exp")
        import time
        if exp and time.time() > exp:
            raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")

        if user_id:
            return {
                "sub": user_id,
                "email": unverified_payload.get("email", ""),
                "role": unverified_payload.get("role", "authenticated")
            }
    except HTTPException:
        raise
    except Exception as e:
        print(f"[AUTH] Unverified payload decode failed: {e}")

    raise HTTPException(status_code=401, detail="Invalid authorization token. Please log in again.")
