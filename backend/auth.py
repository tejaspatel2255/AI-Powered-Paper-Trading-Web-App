import os
import base64
import requests
import jwt
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

# Cache JWKS so we don't fetch on every request
_jwks_cache = None

def _fetch_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is not None:
        return _jwks_cache
    try:
        resp = requests.get(f"{SUPABASE_URL}/.well-known/jwks.json", timeout=10)
        resp.raise_for_status()
        _jwks_cache = resp.json()
        print(f"[AUTH] JWKS fetched: {len(_jwks_cache.get('keys', []))} key(s)")
        return _jwks_cache
    except Exception as e:
        print(f"[AUTH] Failed to fetch JWKS: {e}")
        return {"keys": []}


def _verify_es256(token: str) -> dict:
    """Verify ES256 (ECC P-256) token using Supabase JWKS public keys."""
    from jwt.algorithms import ECAlgorithm

    jwks = _fetch_jwks()
    keys = jwks.get("keys", [])
    if not keys:
        raise ValueError("No JWKS keys available")

    # Try to get the kid from the token header to find the right key
    try:
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")
    except Exception:
        kid = None

    # Try each key in JWKS
    last_error = None
    for key_data in keys:
        if kid and key_data.get("kid") != kid:
            continue
        try:
            public_key = ECAlgorithm.from_jwk(key_data)
            payload = jwt.decode(
                token,
                public_key,
                algorithms=["ES256"],
                options={"verify_aud": False}
            )
            return payload
        except jwt.ExpiredSignatureError:
            raise  # Re-raise immediately
        except Exception as e:
            last_error = e
            continue

    raise ValueError(f"ES256 verification failed with all JWKS keys: {last_error}")


def _verify_hs256(token: str) -> dict:
    """Verify legacy HS256 (shared secret) token."""
    if not SUPABASE_JWT_SECRET:
        raise ValueError("SUPABASE_JWT_SECRET not set")

    secrets = [SUPABASE_JWT_SECRET]
    # Also try base64-decoded variants
    for pad in ["", "=="]:
        try:
            secrets.append(base64.b64decode(SUPABASE_JWT_SECRET + pad))
        except Exception:
            pass
    try:
        secrets.append(base64.urlsafe_b64decode(SUPABASE_JWT_SECRET + "=="))
    except Exception:
        pass

    last_error = None
    for secret in secrets:
        try:
            payload = jwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                options={"verify_aud": False}
            )
            return payload
        except jwt.ExpiredSignatureError:
            raise
        except Exception as e:
            last_error = e
            continue

    raise ValueError(f"HS256 verification failed: {last_error}")


def get_current_user(authorization: str = Header(None)):
    """
    Decodes Supabase JWT tokens.
    - ES256 (ECC P-256): verified via Supabase JWKS public keys (new default)
    - HS256 (shared secret): verified via SUPABASE_JWT_SECRET env var (legacy)
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else authorization.strip()

    # Step 1: Peek at the algorithm WITHOUT verifying signature
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg", "HS256")
    except Exception as e:
        print(f"[AUTH] Could not decode JWT header: {e}")
        raise HTTPException(status_code=401, detail="Malformed authorization token.")

    print(f"[AUTH] Token algorithm: {alg}")

    try:
        # Step 2: Route to correct verifier based on algorithm
        if alg in ("ES256", "RS256"):
            payload = _verify_es256(token)
        else:
            # HS256 or unknown — try HS256 first, then JWKS as fallback
            try:
                payload = _verify_hs256(token)
            except jwt.ExpiredSignatureError:
                raise
            except Exception:
                # Last resort: try JWKS even for HS256 tokens
                payload = _verify_es256(token)

        return payload

    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
    except Exception as e:
        print(f"[AUTH] All verification methods failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid authorization token. Please log in again.")
