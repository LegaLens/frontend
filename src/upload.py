from ..middleware.jwt_auth import get_user_from_jwt

async def get_user_id(request: Request) -> str:
    """Extract user ID from JWT token"""
    return await get_user_from_jwt(request)