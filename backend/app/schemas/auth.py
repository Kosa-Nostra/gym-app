"""
Pydantic-схемы для аутентификации и профиля пользователя.
"""

from pydantic import BaseModel, EmailStr, Field


# ─── Запросы ───

class RegisterRequest(BaseModel):
    """Схема регистрации нового пользователя."""
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=120)
    sensitivity_k: float = Field(default=0.030, ge=0.01, le=0.10)
    weight_step: float = Field(default=2.50, ge=0.5, le=10.0)


class LoginRequest(BaseModel):
    """Схема входа пользователя."""
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    """Схема обновления токена."""
    refresh_token: str


class UpdateUserSettingsRequest(BaseModel):
    """Схема обновления параметров авторегуляции пользователя."""
    full_name: str | None = None
    sensitivity_k: float | None = Field(default=None, ge=0.01, le=0.10)
    weight_step: float | None = Field(default=None, ge=0.5, le=10.0)


class GoogleLoginRequest(BaseModel):
    """Схема авторизации через официальный Google ID Token."""
    id_token: str = Field(..., min_length=10, description="JWT ID Token от Google Identity Services")


class OAuthLoginRequest(BaseModel):
    """Схема авторизации через OAuth."""
    provider: str = Field(default="google")
    id_token: str = Field(..., min_length=10, description="ID Token от Google")


# ─── Ответы ───

class TokenResponse(BaseModel):
    """Ответ с токенами."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """Публичное представление пользователя."""
    id: str
    email: str
    full_name: str
    role: str
    sensitivity_k: float
    weight_step: float
    oauth_provider: str | None = None
    avatar_url: str | None = None

    model_config = {"from_attributes": True}
