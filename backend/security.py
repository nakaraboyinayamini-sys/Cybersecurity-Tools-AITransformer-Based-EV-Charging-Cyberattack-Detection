"""
NEXUS GUARD v2.0 — Enterprise Security Layer
JWT authentication, API keys, password hashing, RBAC, rate limiting.
"""

import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any, List
from jose import JWTError, jwt
from passlib.context import CryptContext

from backend.config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES

# --- Password hashing ---
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


# --- JWT ---
def create_access_token(
    data: Dict[str, Any],
    expires_delta: Optional[timedelta] = None,
) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(data: Dict[str, Any]) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


# --- API Keys ---
def generate_api_key() -> str:
    """Generate a secure API key prefix + random suffix."""
    return f"ng_live_{secrets.token_urlsafe(32)}"


def hash_api_key(api_key: str) -> str:
    return get_password_hash(api_key)


def verify_api_key(plain_key: str, hashed_key: str) -> bool:
    return verify_password(plain_key, hashed_key)


# --- RBAC ---
class Role:
    ADMIN = "admin"
    SECURITY_MANAGER = "security_manager"
    SOC_ANALYST = "soc_analyst"
    GRID_OPERATOR = "grid_operator"
    READ_ONLY_AUDITOR = "read_only_auditor"


ROLE_PERMISSIONS: Dict[str, List[str]] = {
    Role.ADMIN: [
        "stations:read", "stations:write", "stations:delete",
        "alerts:read", "alerts:write", "alerts:acknowledge", "alerts:resolve",
        "logs:read", "logs:export", "logs:clear",
        "model:read", "model:retrain", "model:deploy",
        "users:read", "users:write", "users:delete",
        "tenants:read", "tenants:write",
        "system:config", "system:metrics",
    ],
    Role.SECURITY_MANAGER: [
        "stations:read", "stations:write",
        "alerts:read", "alerts:write", "alerts:acknowledge", "alerts:resolve",
        "logs:read", "logs:export",
        "model:read", "model:retrain",
        "users:read",
        "system:metrics",
    ],
    Role.SOC_ANALYST: [
        "stations:read",
        "alerts:read", "alerts:write", "alerts:acknowledge",
        "logs:read", "logs:export",
        "model:read",
    ],
    Role.GRID_OPERATOR: [
        "stations:read", "stations:write",
        "alerts:read",
        "logs:read",
        "model:read",
    ],
    Role.READ_ONLY_AUDITOR: [
        "stations:read",
        "alerts:read",
        "logs:read",
        "model:read",
        "system:metrics",
    ],
}


def has_permission(user_roles: List[str], permission: str) -> bool:
    for role in user_roles:
        if permission in ROLE_PERMISSIONS.get(role, []):
            return True
    return False


def require_permission(permission: str):
    """Decorator factory for endpoint-level permission checks."""
    from fastapi import HTTPException, status, Depends

    def checker(current_user=Depends(lambda: None)):  # type: ignore
        # Actual dependency is resolved in deps.py; this is a type helper.
        return current_user

    checker.required_permission = permission  # type: ignore
    return checker
