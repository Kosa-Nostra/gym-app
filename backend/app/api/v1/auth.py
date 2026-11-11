"""
API-роутер аутентификации — регистрация, вход, обновление токенов, профиль.
"""

from fastapi import APIRouter, Cookie, Response, status

from app.api.deps import CurrentUser, DBSession
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    OAuthLoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UpdateUserSettingsRequest,
    UserResponse,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Аутентификация"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, db: DBSession) -> UserResponse:
    """Регистрация нового пользователя."""
    return await auth_service.register_user(db, data)


@router.post("/login", response_model=TokenResponse)
async def login(
    data: LoginRequest,
    response: Response,
    db: DBSession,
) -> TokenResponse:
    """Вход по email и паролю — установка HttpOnly cookie для refresh-токена."""
    tokens = await auth_service.login_user(db, data)
    response.set_cookie(
        key="refresh_token",
        value=tokens.refresh_token,
        httponly=True,
        samesite="lax",
        secure=False,  # True в продакшене при HTTPS
        max_age=30 * 24 * 60 * 60,
    )
    return tokens


@router.post("/google", response_model=TokenResponse)
@router.post("/oauth", response_model=TokenResponse)
async def google_oauth_login(
    data: GoogleLoginRequest | OAuthLoginRequest,
    response: Response,
    db: DBSession,
) -> TokenResponse:
    """Официальный вход или регистрация через Google OAuth (id_token)."""
    tokens = await auth_service.verify_google_and_login(db, data.id_token)
    response.set_cookie(
        key="refresh_token",
        value=tokens.refresh_token,
        httponly=True,
        samesite="lax",
        secure=False,  # True в продакшене при HTTPS
        max_age=30 * 24 * 60 * 60,
    )
    return tokens


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    db: DBSession,
    response: Response,
    body: RefreshRequest | None = None,
    refresh_token: str | None = Cookie(None),
) -> TokenResponse:
    """Обновление access токена по refresh токену (из cookie или body)."""
    token_str = (body.refresh_token if body else None) or refresh_token
    if not token_str:
        from fastapi import HTTPException
        raise HTTPException(status_code=401, detail="Refresh токен не передан")

    tokens = await auth_service.refresh_tokens(db, token_str)
    response.set_cookie(
        key="refresh_token",
        value=tokens.refresh_token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=30 * 24 * 60 * 60,
    )
    return tokens


@router.get("/me", response_model=UserResponse)
async def get_me(user: CurrentUser) -> UserResponse:
    """Получить данные профиля текущего авторизованного пользователя."""
    return UserResponse.model_validate(user)


@router.put("/settings", response_model=UserResponse)
async def update_settings(
    data: UpdateUserSettingsRequest,
    user: CurrentUser,
    db: DBSession,
) -> UserResponse:
    """Обновить настройки пользователя (sensitivity_k, weight_step)."""
    return await auth_service.update_settings(db, user.id, data)
