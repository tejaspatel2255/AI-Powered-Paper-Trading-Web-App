import os
import jwt
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

_jwks_client_primary = jwt.PyJWKClient(f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json") if SUPABASE_URL else None
_jwks_client_fallback = jwt.PyJWKClient(f"{SUPABASE_URL}/.well-known/jwks.json") if SUPABASE_URL else None


def get_current_user(authorization: str = Header(None)):
    """
    Decodes and strictly verifies JWT tokens.
    Requires exp, audience 'authenticated', and verified signature.
    Supports HS256 with SUPABASE_JWT_SECRET, and ES256/RS256 via JWKS.
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else authorization.strip()

    if not token or token in ("null", "undefined"):
        raise HTTPException(status_code=401, detail="Authorization token is empty or invalid")

    try:
        header = jwt.get_unverified_header(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid authorization token.")

    alg = header.get("alg")
    if not alg or alg == "none":
        raise HTTPException(status_code=401, detail="Invalid authorization token.")

    decode_options = {
        "require": ["exp"],
        "verify_exp": True,
        "verify_aud": True,
    }

    try:
        if alg == "HS256":
            secret = os.getenv("SUPABASE_JWT_SECRET", SUPABASE_JWT_SECRET)
            if not secret:
                raise HTTPException(status_code=401, detail="Invalid authorization token.")
            payload = jwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                audience="authenticated",
                options=decode_options,
            )
        elif alg in ("ES256", "RS256"):
            signing_key = None
            if _jwks_client_primary:
                try:
                    signing_key = _jwks_client_primary.get_signing_key_from_jwt(token)
                except Exception:
                    signing_key = None
            if signing_key is None and _jwks_client_fallback:
                try:
                    signing_key = _jwks_client_fallback.get_signing_key_from_jwt(token)
                except Exception:
                    signing_key = None

            if not signing_key:
                raise HTTPException(status_code=401, detail="Invalid authorization token.")

            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
                options=decode_options,
            )
        else:
            raise HTTPException(status_code=401, detail="Invalid authorization token.")

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid authorization token.")

        return {
            "sub": user_id,
            "email": payload.get("email", ""),
            "role": payload.get("role", "authenticated")
        }

    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid authorization token.")
