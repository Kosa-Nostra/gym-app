"""
Тесты для жизненного цикла тренировочных сессий:
- Редактирование сессии (PATCH /sessions/{id})
- Повтор тренировки (POST /sessions/{id}/repeat)
- Полное удаление сессии (DELETE /sessions/{id})
"""

from unittest.mock import patch, MagicMock
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.core.config import settings


@pytest.mark.asyncio
async def test_session_lifecycle_edit_repeat_delete():
    transport = ASGITransport(app=app)

    # 1. Авторизуемся через мок Google
    mock_google_info = {
        "email": "session_tester@gmail.com",
        "email_verified": "true",
        "sub": "google_sub_session_tester_123",
        "name": "Session Tester",
        "picture": "https://lh3.googleusercontent.com/a/test",
        "aud": settings.GOOGLE_CLIENT_ID,
    }
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_google_info

    with patch("app.services.auth_service.httpx.AsyncClient.get", return_value=mock_resp):
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            login_resp = await client.post(
                "/api/v1/auth/google",
                json={"id_token": "valid_mock_token_session_tester"},
            )
            assert login_resp.status_code == 200
            token = login_resp.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 2. Создаем сессию
        start_resp = await client.post(
            "/api/v1/sessions/start",
            json={},
            headers=headers,
        )
        assert start_resp.status_code == 201
        session_data = start_resp.json()
        session_id = session_data["id"]
        assert session_data["is_completed"] is False

        # 3. Редактируем сессию (PATCH)
        update_resp = await client.patch(
            f"/api/v1/sessions/{session_id}",
            json={
                "notes": "Отличная интенсивная тренировка",
                "readiness_score": 9,
            },
            headers=headers,
        )
        assert update_resp.status_code == 200
        updated = update_resp.json()
        assert updated["notes"] == "Отличная интенсивная тренировка"
        assert updated["readiness_score"] == 9

        # 4. Завершаем сессию, а затем открываем её заново для редактирования (reopen)
        finish_resp = await client.post(
            f"/api/v1/sessions/{session_id}/finish",
            json={"readiness_score": 8, "notes": "Завершена"},
            headers=headers,
        )
        assert finish_resp.status_code == 200
        assert finish_resp.json()["is_completed"] is True

        reopen_resp = await client.post(
            f"/api/v1/sessions/{session_id}/reopen",
            headers=headers,
        )
        assert reopen_resp.status_code == 200
        assert reopen_resp.json()["is_completed"] is False

        # 5. Повторяем тренировку (POST /repeat)
        repeat_resp = await client.post(
            f"/api/v1/sessions/{session_id}/repeat",
            headers=headers,
        )
        assert repeat_resp.status_code == 201
        repeated = repeat_resp.json()
        repeated_id = repeated["id"]
        assert repeated_id != session_id
        assert repeated["is_completed"] is False

        # 6. Удаляем обе сессии (DELETE)
        del_resp = await client.delete(
            f"/api/v1/sessions/{session_id}",
            headers=headers,
        )
        assert del_resp.status_code == 204

        del_repeated_resp = await client.delete(
            f"/api/v1/sessions/{repeated_id}",
            headers=headers,
        )
        assert del_repeated_resp.status_code == 204

        # 6. Проверяем, что исходная сессия больше не существует (404)
        get_resp = await client.get(
            f"/api/v1/sessions/{session_id}",
            headers=headers,
        )
        assert get_resp.status_code == 404
