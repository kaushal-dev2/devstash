from rest_framework.test import APIClient


def test_schema_lists_the_health_endpoint(api_client: APIClient) -> None:
    response = api_client.get("/api/schema/", HTTP_ACCEPT="application/json")

    assert response.status_code == 200
    assert "/api/health/" in response.json()["paths"]


def test_swagger_docs_page_loads(api_client: APIClient) -> None:
    response = api_client.get("/api/docs/")

    assert response.status_code == 200
