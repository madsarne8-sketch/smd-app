"""Tests of the REST API using FastAPI's TestClient."""

from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from ledger import api, storage
from ledger.db import Account


@pytest.fixture
def client(db):
    """Use the test database for every API request."""
    db.add(Account(name="checking"))
    db.commit()

    def override_session():
        yield db

    api.app.dependency_overrides[api.get_session] = override_session

    with TestClient(api.app) as test_client:
        yield test_client

    api.app.dependency_overrides.clear()


def test_list_accounts(client):
    response = client.get("/api/accounts")

    assert response.status_code == 200
    assert response.json() == []


def test_create_transaction(client):
    response = client.post(
        "/api/transactions",
        json={
            "date": "2026-03-31",
            "account": "checking",
            "description": "Lunch",
            "category": "restaurants",
            "amount": "-12.50",
        },
    )

    assert response.status_code == 201
    assert response.json()["id"] is not None
    assert response.json()["amount"] == "-12.50"


def test_list_transactions_with_category_filter(client, db):
    storage.add_transaction(
        db,
        "checking",
        Decimal("-12.50"),
        "restaurants",
        "Lunch",
        date(2026, 3, 31),
    )
    storage.add_transaction(
        db,
        "checking",
        Decimal("-5.00"),
        "transport",
        "Metro",
        date(2026, 3, 31),
    )

    response = client.get("/api/transactions?category=restaurants")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["category"] == "restaurants"


def test_unknown_transaction_returns_404(client):
    response = client.get("/api/transactions/99999")

    assert response.status_code == 404


def test_unknown_account_returns_400(client):
    response = client.post(
        "/api/transactions",
        json={
            "date": "2026-03-31",
            "account": "credit",
            "description": "Coffee",
            "category": "restaurants",
            "amount": "-5.00",
        },
    )

    assert response.status_code == 400


def test_invalid_date_returns_422(client):
    response = client.post(
        "/api/transactions",
        json={
            "date": "31/03/2026",
            "account": "checking",
            "description": "Coffee",
            "category": "restaurants",
            "amount": "-5.00",
        },
    )

    assert response.status_code == 422


def test_delete_transaction(client, db):
    """A deleted transaction returns 204 and can no longer be retrieved."""
    saved = storage.add_transaction(
        db,
        "checking",
        Decimal("-12.50"),
        "restaurants",
        "Lunch",
        date(2026, 3, 31),
    )

    response = client.delete(f"/api/transactions/{saved.id}")

    assert response.status_code == 204

    missing = client.get(f"/api/transactions/{saved.id}")

    assert missing.status_code == 404


def test_delete_unknown_transaction_returns_404(client):
    response = client.delete("/api/transactions/99999")

    assert response.status_code == 404


def test_cors_allowed_origin(client):
    """The local frontend is allowed to access the API."""
    response = client.get(
        "/api/accounts",
        headers={"Origin": "http://localhost:5500"},
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5500"


def test_cors_disallowed_origin(client):
    """An unapproved website does not receive CORS permission."""
    response = client.get(
        "/api/accounts",
        headers={"Origin": "https://unapproved.example"},
    )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_cors_post_preflight(client):
    """The browser can preflight a transaction creation request."""
    response = client.options(
        "/api/transactions",
        headers={
            "Origin": "http://localhost:5500",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5500"
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "content-type" in response.headers["access-control-allow-headers"].lower()
