import os
import jwt
from fastapi import HTTPException, Header, Depends
from dotenv import load_dotenv

load_dotenv()

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")

def get_current_user(authorization: str = Header(None)):
    """
    Decodes the Supabase JWT token passed from the frontend client.
    Extracts the user's identity (UUID) from the token's 'sub' claim.
    Supports both case-insensitive Bearer prefix and raw token formats.
    """
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Authorization header is missing"
        )
    
    token = authorization
    if authorization.lower().startswith("bearer "):
        token = authorization[7:]
        
    token = token.strip()
    
    if not SUPABASE_JWT_SECRET:
        raise HTTPException(
            status_code=500, 
            detail="SUPABASE_JWT_SECRET environment variable is missing on backend"
        )
    
    try:
        # Decode the token using the secret. Supabase JWTs are HS256 encoded.
        # We disable audience verification because it can vary (e.g. 'authenticated'),
        # but the token signature itself will verify validity.
        payload = jwt.decode(
            token, 
            SUPABASE_JWT_SECRET, 
            algorithms=["HS256"], 
            options={"verify_aud": False}
        )
        return payload
    except jwt.ExpiredSignatureError as e:
        print(f"JWT Expired Signature: {e}")
        raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
    except Exception as e:
        print(f"JWT Decode error: {e}. Trying base64 decoded secret...")
        # Fallback: Supabase JWT secrets are base64-encoded.
        try:
            import base64
            decoded_secret = base64.b64decode(SUPABASE_JWT_SECRET)
            payload = jwt.decode(
                token, 
                decoded_secret, 
                algorithms=["HS256"], 
                options={"verify_aud": False}
            )
            return payload
        except Exception as e_inner:
            print(f"JWT decode with base64 decoded secret failed: {e_inner}")
            raise HTTPException(status_code=401, detail="Invalid authorization token.")
