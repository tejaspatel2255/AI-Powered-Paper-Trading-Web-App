import os
import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

# Supabase JWKS endpoint — provides the correct public key for ES256 verification
# This handles automatic key rotation and works with both HS256 and ES256 tokens
_jwks_client = None

def _get_jwks_client():
    global _jwks_client
    if _jwks_client is None and SUPABASE_URL:
        try:
            _jwks_client = PyJWKClient(f"{SUPABASE_URL}/.well-known/jwks.json", cache_keys=True)
        except Exception as e:
            print(f"[AUTH] Failed to initialize JWKS client: {e}")
    return _jwks_client


def get_current_user(authorization: str = Header(None)):
    """
    Decodes the Supabase JWT token from the frontend.
    Supports both:
    - ES256 (ECC P-256) — Supabase's new default asymmetric key (verified via JWKS)
    - HS256 — Legacy shared secret (verified via SUPABASE_JWT_SECRET env var)
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization
    if authorization.lower().startswith("bearer "):
        token = authorization[7:]
    token = token.strip()

    # --- Attempt 1: JWKS-based verification (ES256 / ECC P-256) ---
    # This is the modern Supabase approach. Fetches the correct public key automatically.
    jwks_client = _get_jwks_client()
    if jwks_client:
        try:
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256", "HS256"],
                options={"verify_aud": False}
            )
            return payload
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
        except Exception as e:
            print(f"[AUTH] JWKS verification failed: {e}. Trying HS256 fallback...")

    # --- Attempt 2: Legacy HS256 shared secret fallback ---
    if SUPABASE_JWT_SECRET:
        import base64
        secrets_to_try = [SUPABASE_JWT_SECRET]
        try:
            padded = SUPABASE_JWT_SECRET + "=" * (-len(SUPABASE_JWT_SECRET) % 4)
            secrets_to_try.append(base64.b64decode(padded))
        except Exception:
            pass
        try:
            padded = SUPABASE_JWT_SECRET + "=" * (-len(SUPABASE_JWT_SECRET) % 4)
            secrets_to_try.append(base64.urlsafe_b64decode(padded))
        except Exception:
            pass

        for secret in secrets_to_try:
            try:
                payload = jwt.decode(
                    token,
                    secret,
                    algorithms=["HS256"],
                    options={"verify_aud": False}
                )
                return payload
            except jwt.ExpiredSignatureError:
                raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
            except Exception:
                continue

    print(f"[AUTH] All JWT verification methods failed.")
    raise HTTPException(status_code=401, detail="Invalid authorization token. Please log in again.")
