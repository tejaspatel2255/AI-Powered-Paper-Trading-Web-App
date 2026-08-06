import os
from fastapi import HTTPException, Header
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

# Dedicated auth client using anon key — used only for token validation
_auth_client = None

def _get_auth_client():
    global _auth_client
    if _auth_client is None and SUPABASE_URL and SUPABASE_ANON_KEY:
        try:
            _auth_client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
        except Exception as e:
            print(f"[AUTH] Failed to create auth client: {e}")
    return _auth_client


def get_current_user(authorization: str = Header(None)):
    """
    Validates the Supabase JWT by calling Supabase's own /auth/v1/user endpoint.
    This works with ANY signing algorithm (ES256, HS256, RS256) automatically —
    no need to maintain JWKS cache or know the JWT secret format.
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else authorization.strip()

    if not token or token in ("null", "undefined"):
        raise HTTPException(status_code=401, detail="Authorization token is empty or invalid")

    client = _get_auth_client()
    if not client:
        raise HTTPException(
            status_code=500,
            detail="Auth service unavailable — SUPABASE_URL or SUPABASE_ANON_KEY not configured"
        )

    try:
        # Supabase validates the token against its own auth server — works with ES256 and HS256
        user_response = client.auth.get_user(token)

        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid or expired token. Please log in again.")

        user = user_response.user
        return {
            "sub": user.id,
            "email": user.email,
            "role": getattr(user, "role", "authenticated"),
        }

    except HTTPException:
        raise
    except Exception as e:
        err_msg = str(e).lower()
        print(f"[AUTH] Supabase token validation error: {e}")
        if "expired" in err_msg or "jwt expired" in err_msg:
            raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
        raise HTTPException(status_code=401, detail="Invalid authorization token. Please log in again.")
