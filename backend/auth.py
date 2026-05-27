import os
import jwt
from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv

load_dotenv()

security = HTTPBearer()
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Decodes the Supabase JWT token passed from the frontend client.
    Extracts the user's identity (UUID) from the token's 'sub' claim.
    """
    token = credentials.credentials
    if not SUPABASE_JWT_SECRET:
        # In local development if secret is not set, print a warning but we must enforce it for production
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
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token session has expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid authorization token.")
