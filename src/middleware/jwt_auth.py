import jwt
from fastapi import Request, HTTPException
from typing import Optional

async def get_user_from_jwt(request: Request) -> str:
    """Extract user_id from JWT token in Authorization header"""
    auth_header = request.headers.get("Authorization")
    
    if not auth_header:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header format")
    
    token = auth_header.split(" ")[1]
    
    try:
        # Decode JWT token (you'll need to configure SECRET_KEY and ALGORITHM)
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )
        
        user_id = payload.get("sub")  # 'sub' contains user_id
        if not user_id:
            raise HTTPException(status_code=401, detail="User ID not found in token")
        
        return user_id
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")