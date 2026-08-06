import os
import base64
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

def get_current_user(authorization: str = Header(None)):
    """
    Decodes the Supabase JWT token passed from the frontend client.
    Supabase JWT secrets are base64-encoded strings - must decode to raw bytes before verifying.
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header is missing")

    token = authorization
    if authorization.lower().startswith("bearer "):
        token = authorization[7:]
    token = token.strip()

    if not SUPABASE_JWT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="SUPABASE_JWT_SECRET environment variable is missing on backend"
        )

    # Try all three possible secret formats that Supabase/Render might use
    import jwt as pyjwt

    decode_opts = {"verify_aud": False}

    # Format 1: Plain string (as stored in env)
    # Format 2: Base64-decoded bytes (Supabase internally stores base64-encoded secrets)
    # Format 3: Base64url-decoded bytes
    secrets = []

    # Raw string form
    secrets.append(SUPABASE_JWT_SECRET)

    # Standard base64 decoded
    try:
        padded = SUPABASE_JWT_SECRET + "=" * (-len(SUPABASE_JWT_SECRET) % 4)
        secrets.append(base64.b64decode(padded))
    except Exception:
        pass

    # URL-safe base64 decoded
    try:
        padded = SUPABASE_JWT_SECRET + "=" * (-len(SUPABASE_JWT_SECRET) % 4)
        secrets.append(base64.urlsafe_b64decode(padded))
    except Exception:
        pass

    last_error = None
    for secret in secrets:
        try:
            payload = pyjwt.decode(
                token,
                secret,
                algorithms=["HS256"],
                options=decode_opts
            )
            return payload
        except pyjwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=401,
                detail="Token session has expired. Please log in again."
            )
        except pyjwt.DecodeError as e:
            last_error = e
            continue
        except Exception as e:
            last_error = e
            continue

    print(f"[AUTH] JWT decode failed. Secret length: {len(SUPABASE_JWT_SECRET)}. Last error: {last_error}")
    raise HTTPException(
        status_code=401,
        detail="Invalid authorization token. Please log in again."
    )
