"""
Сервис аутентификации — регистрация, вход, обновление токенов и профиль.
"""

import secrets
from fastapi import HTTPException, status
import httpx
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserRole
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    OAuthLoginRequest,
    RegisterRequest,
    TokenResponse,
    UpdateUserSettingsRequest,
    UserResponse,
)


async def register_user(
    db: AsyncSession,
    data: RegisterRequest,
) -> UserResponse:
    """Регистрация нового пользователя."""
    stmt = select(User).where(User.email == data.email)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким email уже существует",
        )

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role=UserRole.athlete,
        sensitivity_k=data.sensitivity_k,
        weight_step=data.weight_step,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    return UserResponse.model_validate(user)


async def login_user(
    db: AsyncSession,
    data: LoginRequest,
) -> TokenResponse:
    """Аутентификация пользователя и выдача пары токенов."""
    stmt = select(User).where(User.email == data.email)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
        )

    access_token = create_access_token(user.id, {"role": user.role.value})
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


async def refresh_tokens(
    db: AsyncSession,
    refresh_token: str,
) -> TokenResponse:
    """Обновление токенов по действующему refresh-токену."""
    try:
        payload = decode_token(refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Невалидный refresh-токен",
        )

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Токен не является refresh-токеном",
        )

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Невалидный refresh-токен",
        )

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Пользователь не найден",
        )

    new_access = create_access_token(user.id, {"role": user.role.value})
    new_refresh = create_refresh_token(user.id)

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
    )


async def update_settings(
    db: AsyncSession,
    user_id: str,
    data: UpdateUserSettingsRequest,
) -> UserResponse:
    """Обновление настроек пользователя."""
    stmt = select(User).where(User.id == user_id)
    user = (await db.execute(stmt)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    if data.full_name is not None:
        user.full_name = data.full_name
    if data.sensitivity_k is not None:
        user.sensitivity_k = data.sensitivity_k
    if data.weight_step is not None:
        user.weight_step = data.weight_step

    await db.commit()
    await db.refresh(user)
    return UserResponse.model_validate(user)


async def verify_google_and_login(
    db: AsyncSession,
    id_token: str,
) -> TokenResponse:
    """
    Реальная авторизация через официальный Google ID Token.
    Проверяет токен напрямую через Google OAuth tokeninfo API.
    """
    if not id_token or len(id_token.strip()) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не передан токен авторизации Google (id_token)",
        )

    clean_token = id_token.strip()

    # Верифицируем токен через Google API
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": clean_token},
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Не удалось связаться с серверами Google: {str(e)}",
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Токен Google не прошёл проверку подлинности",
        )

    info = resp.json()

    # Проверяем, что email верифицирован Google
    email_verified = info.get("email_verified")
    if email_verified not in (True, "true", "True"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email аккаунта Google не верифицирован",
        )

    # Проверяем Client ID (audience)
    aud = info.get("aud")
    if settings.GOOGLE_CLIENT_ID and aud != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Токен Google выдан для другого Client ID",
        )

    google_sub = info.get("sub")
    email = info.get("email")
    if not email or not google_sub:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google не предоставил email или идентификатор пользователя",
        )

    email = str(email).strip().lower()
    full_name = info.get("name") or email.split("@")[0].capitalize()
    avatar_url = info.get("picture")

    # 1. Поиск существующего пользователя по google oauth_id
    stmt = select(User).where(
        User.oauth_provider == "google",
        User.oauth_id == google_sub,
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    # 2. Если не найден по oauth_id, ищем по email (привязка аккаунта)
    if not user:
        stmt = select(User).where(User.email == email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        if user:
            user.oauth_provider = "google"
            user.oauth_id = google_sub
            if avatar_url:
                user.avatar_url = avatar_url
            if not user.full_name or user.full_name == "Атлет":
                user.full_name = full_name
            await db.commit()
            await db.refresh(user)

    # 3. Если такого пользователя нет — регистрируем нового
    if not user:
        random_pwd = secrets.token_urlsafe(32)
        user = User(
            email=email,
            hashed_password=hash_password(random_pwd),
            full_name=full_name,
            role=UserRole.athlete,
            is_active=True,
            oauth_provider="google",
            oauth_id=google_sub,
            avatar_url=avatar_url,
            sensitivity_k=0.030,
            weight_step=2.50,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    access_token = create_access_token(user.id, {"role": user.role.value})
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


async def oauth_login_or_register(
    db: AsyncSession,
    data: OAuthLoginRequest | GoogleLoginRequest,
) -> TokenResponse:
    """Единый вход через Google OAuth."""
    return await verify_google_and_login(db, data.id_token)
