from unittest import mock

import pytest
from django.db import OperationalError
from rest_framework.test import APIClient

HEALTH_URL = "/api/health/"


@pytest.mark.django_db
def test_health_is_ok_with_a_working_database(api_client: APIClient) -> None:
    response = api_client.get(HEALTH_URL)

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_health_returns_503_when_the_database_is_unreachable(
    api_client: APIClient,
) -> None:
    with mock.patch("config.views.connection") as fake_connection:
        fake_connection.ensure_connection.side_effect = OperationalError("down")
        response = api_client.get(HEALTH_URL)

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unreachable"}
