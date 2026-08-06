import os
import jwt
import base64
from fastapi import HTTPException, Header
from dotenv import load_dotenv

load_dotenv()

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")

def get_current_user(authorization: str = Header(None)):
    """
    Decodes the Supabase JWT token passed from the frontend client.
    Extracts the user's identity (UUID) from the token's 'sub' claim.
    Supabase JWT secrets are plain UTF-8 strings — HS256 signed.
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

    # Build list of secrets to try: plain string first, then base64-decoded fallback
    secrets_to_try = [SUPABASE_JWT_SECRET]
    try:
        # Pad the secret for valid base64 and try decoded form as fallback
        decoded_secret = base64.b64decode(SUPABASE_JWT_SECRET + "==")
        secrets_to_try.append(decoded_secret)
    except Exception:
        pass

    last_error = None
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
        except Exception as e:
            last_error = e
            continue

    print(f"JWT decode failed with all secret variants: {last_error}")
    raise HTTPException(status_code=401, detail="Invalid authorization token. Please log in again.")
