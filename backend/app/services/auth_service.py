"""
Сервис аутентификации — регистрация, вход, обновление токенов и профиль.
"""

import secrets
from fastapi import HTTPException, status
import httpx
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserRole
from app.schemas.auth import (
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


async def oauth_login_or_register(
    db: AsyncSession,
    data: OAuthLoginRequest,
) -> TokenResponse:
    """Вход или регистрация пользователя через OAuth (Google / Apple)."""
    provider = data.provider.strip().lower()
    if provider not in ("google", "apple"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Неподдерживаемый OAuth провайдер: {data.provider}",
        )

    email = data.email
    full_name = data.full_name
    oauth_id = data.oauth_id
    avatar_url = data.avatar_url

    # Если передан id_token, пробуем извлечь / верифицировать данные
    if data.id_token:
        if provider == "google":
            try:
                async with httpx.AsyncClient(timeout=5.0) as client:
                    resp = await client.get(
                        f"https://oauth2.googleapis.com/tokeninfo?id_token={data.id_token}"
                    )
                    if resp.status_code == 200:
                        info = resp.json()
                        email = info.get("email") or email
                        full_name = info.get("name") or full_name
                        oauth_id = info.get("sub") or oauth_id
                        avatar_url = info.get("picture") or avatar_url
                    else:
                        claims = jwt.get_unverified_claims(data.id_token)
                        email = claims.get("email") or email
                        full_name = claims.get("name") or full_name
                        oauth_id = claims.get("sub") or oauth_id
                        avatar_url = claims.get("picture") or avatar_url
            except Exception:
                try:
                    claims = jwt.get_unverified_claims(data.id_token)
                    email = claims.get("email") or email
                    full_name = claims.get("name") or full_name
                    oauth_id = claims.get("sub") or oauth_id
                    avatar_url = claims.get("picture") or avatar_url
                except Exception:
                    pass

        elif provider == "apple":
            try:
                claims = jwt.get_unverified_claims(data.id_token)
                email = claims.get("email") or email
                oauth_id = claims.get("sub") or oauth_id
            except Exception:
                pass

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не удалось определить email пользователя от OAuth-провайдера",
        )

    email = str(email).strip().lower()
    if not oauth_id:
        oauth_id = f"{provider}_{email}"

    if not full_name:
        full_name = email.split("@")[0].replace(".", " ").capitalize()

    # 1. Поиск по (oauth_provider, oauth_id)
    stmt = select(User).where(
        User.oauth_provider == provider,
        User.oauth_id == oauth_id,
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    # 2. Поиск по email, если не найден по oauth_id
    if not user:
        stmt = select(User).where(User.email == email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        if user:
            # Привязываем OAuth к существующему аккаунту
            user.oauth_provider = provider
            user.oauth_id = oauth_id
            if avatar_url and not user.avatar_url:
                user.avatar_url = avatar_url
            await db.commit()
            await db.refresh(user)

    # 3. Если пользователя нет — создаем нового
    if not user:
        random_pwd = secrets.token_urlsafe(32)
        user = User(
            email=email,
            hashed_password=hash_password(random_pwd),
            full_name=full_name,
            role=UserRole.athlete,
            is_active=True,
            oauth_provider=provider,
            oauth_id=oauth_id,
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
