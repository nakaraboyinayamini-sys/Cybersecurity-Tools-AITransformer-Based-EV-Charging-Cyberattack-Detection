"""
NEXUS GUARD v2.0 — Dependency Injection
Auth dependencies, tenant resolution, rate limiting, audit logging.
"""

from typing import Optional, List, Annotated
from fastapi import Depends, HTTPException, status, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, APIKeyHeader
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from backend.config import SECRET_KEY, ALGORITHM
from backend.database import get_db_session, AsyncSession as AsyncSessionType
from backend.security import decode_token, verify_api_key, hash_api_key, has_permission, Role
from backend.models_db import User, Tenant, ApiKey


# --- Security schemes ---
bearer_scheme = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


# --- Auth dependencies ---

async def get_current_user_optional(
    request: Request,
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(bearer_scheme)] = None,
    api_key: Annotated[Optional[str], Depends(api_key_header)] = None,
) -> Optional[User]:
    """
    Resolve current user from JWT Bearer token OR API Key.
    Returns None if no valid credentials (public endpoints allowed).
    """
    user: Optional[User] = None

    # Try JWT first
    if credentials:
        token = credentials.credentials
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            user_id: str = payload.get("sub")
            if user_id:
                async with get_db_session() as session:
                    result = await session.execute(select(User).where(User.id == user_id))
                    user = result.scalar_one_or_none()
        except JWTError:
            user = None

    # Try API key fallback
    if user is None and api_key:
        try:
            async with get_db_session() as session:
                result = await session.execute(
                    select(ApiKey).where(ApiKey.key_hash == hash_api_key(api_key))
                )
                # Note: In production, store key prefix + hash separately and compare securely.
                # Here we do a simplified lookup. Replace with prefix-based index for scale.
                api_key_obj = result.scalar_one_or_none()
                if api_key_obj and api_key_obj.is_active:
                    result2 = await session.execute(
                        select(User).where(User.id == api_key_obj.user_id)
                    )
                    user = result2.scalar_one_or_none()
                    if user:
                        api_key_obj.last_used_at = __import__("datetime").datetime.now(__import__("datetime").timezone.utc)
                        await session.commit()
        except Exception:
            user = None

    return user


async def get_current_user(
    current_user: Annotated[Optional[User], Depends(get_current_user_optional)],
) -> User:
    """Require authentication; raises 401 if no user."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user


async def get_current_active_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Require active user."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )
    return current_user


# --- RBAC dependency ---

def require_permission(permission: str):
    """Return a dependency that checks the current user has the given permission."""

    async def checker(
        current_user: Annotated[User, Depends(get_current_active_user)],
    ) -> User:
        user_roles = current_user.role_list
        if not has_permission(user_roles, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions: requires '{permission}'",
            )
        return current_user

    return checker


# --- Tenant resolution ---

async def get_current_tenant(
    request: Request,
    current_user: Annotated[Optional[User], Depends(get_current_user_optional)] = None,
) -> Tenant:
    """Resolve tenant from user, header, or default."""
    # 1. From authenticated user
    if current_user:
        async with get_db_session() as session:
            result = await session.execute(select(Tenant).where(Tenant.id == current_user.tenant_id))
            tenant = result.scalar_one_or_none()
            if tenant:
                return tenant

    # 2. From X-Tenant-ID header
    tenant_id = request.headers.get("X-Tenant-ID")
    if tenant_id:
        async with get_db_session() as session:
            result = await session.execute(select(Tenant).where(Tenant.id == tenant_id))
            tenant = result.scalar_one_or_none()
            if tenant:
                return tenant

    # 3. Default tenant
    async with get_db_session() as session:
        result = await session.execute(select(Tenant).where(Tenant.slug == "default"))
        tenant = result.scalar_one_or_none()
        if tenant:
            return tenant

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="No tenant context available",
    )


# --- Type aliases for convenience ---
CurrentUser = Annotated[User, Depends(get_current_active_user)]
CurrentUserOptional = Annotated[Optional[User], Depends(get_current_user_optional)]
CurrentTenant = Annotated[Tenant, Depends(get_current_tenant)]
DbSession = Annotated[AsyncSessionType, Depends(get_db_session)]
