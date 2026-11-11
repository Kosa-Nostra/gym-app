"""
Тесты для Google OAuth аутентификации.
"""

from unittest.mock import patch, MagicMock
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.core.config import settings


@pytest.mark.asyncio
async def test_google_oauth_invalid_token():
    """Тест отклонения невалидного токена Google."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Слишком короткий / пустой токен
        resp = await client.post(
            "/api/v1/auth/google",
            json={"id_token": "short"},
        )
        assert resp.status_code in (400, 422)

        # Несуществующий токен на реальном Google сервере
        resp_fake = await client.post(
            "/api/v1/auth/google",
            json={"id_token": "fake_invalid_google_jwt_token_1234567890"},
        )
        assert resp_fake.status_code in (401, 502)


@pytest.mark.asyncio
async def test_google_oauth_verified_flow():
    """Тест успешной верификации через Google tokeninfo."""
    transport = ASGITransport(app=app)

    mock_google_info = {
        "email": "verified_google_user@gmail.com",
        "email_verified": "true",
        "sub": "google_real_sub_987654321",
        "name": "Реальный Пользователь Google",
        "picture": "https://lh3.googleusercontent.com/a/test-avatar",
        "aud": settings.GOOGLE_CLIENT_ID,
    }

    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = mock_google_info

    with patch("app.services.auth_service.httpx.AsyncClient.get", return_value=mock_response):
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            resp = await client.post(
                "/api/v1/auth/google",
                json={"id_token": "valid_mock_google_id_token_1234567890"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert "access_token" in data
            assert "refresh_token" in data

    # Проверяем получение профиля (вне patch, чтобы не мокать AsyncClient тестового клиента)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        token = data["access_token"]
        me_resp = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me_resp.status_code == 200
        user = me_resp.json()
        assert user["email"] == "verified_google_user@gmail.com"
        assert user["full_name"] == "Реальный Пользователь Google"
        assert user["oauth_provider"] == "google"
        assert user["avatar_url"] == "https://lh3.googleusercontent.com/a/test-avatar"
