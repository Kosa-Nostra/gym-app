"""
Тесты для OAuth аутентификации (Google / Apple).
"""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_oauth_google_and_apple_login():
    """Тест создания пользователя и авторизации через Google и Apple."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Google OAuth
        resp_google = await client.post(
            "/api/v1/auth/oauth",
            json={
                "provider": "google",
                "email": "pytest_google@example.com",
                "full_name": "Pytest Google Athlete",
                "oauth_id": "google_test_sub_1",
            },
        )
        assert resp_google.status_code == 200
        data_google = resp_google.json()
        assert "access_token" in data_google
        assert "refresh_token" in data_google

        # Проверяем me
        token = data_google["access_token"]
        me_resp = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me_resp.status_code == 200
        me_data = me_resp.json()
        assert me_data["email"] == "pytest_google@example.com"
        assert me_data["oauth_provider"] == "google"

        # 2. Apple OAuth
        resp_apple = await client.post(
            "/api/v1/auth/oauth",
            json={
                "provider": "apple",
                "email": "pytest_apple@example.com",
                "full_name": "Pytest Apple Athlete",
                "oauth_id": "apple_test_sub_2",
            },
        )
        assert resp_apple.status_code == 200
        data_apple = resp_apple.json()
        assert "access_token" in data_apple

        # 3. Неподдерживаемый провайдер
        resp_invalid = await client.post(
            "/api/v1/auth/oauth",
            json={
                "provider": "unsupported_provider",
                "email": "bad@example.com",
            },
        )
        assert resp_invalid.status_code == 400
