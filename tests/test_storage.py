"""Tests of database storage using a fresh in-memory SQLite database."""

from datetime import date
from decimal import Decimal

import pytest

from ledger import storage
from ledger.db import Account

DAY = date(2026, 3, 31)


def test_add_and_load_transaction(db):
    """A saved transaction can be loaded with its database ID."""
    db.add(Account(name="checking"))
    db.commit()

    saved = storage.add_transaction(
        db,
        "checking",
        Decimal("-12.50"),
        "restaurants",
        "Lunch",
        DAY,
    )

    transactions = storage.load_transactions(db)

    assert saved.id is not None
    assert len(transactions) == 1
    assert transactions[0].id == saved.id
    assert transactions[0].amount == Decimal("-12.50")


def test_unknown_account_is_refused(db):
    """An unknown account raises ValueError and saves nothing."""
    with pytest.raises(
        ValueError,
        match="there is no account called 'credit'",
    ):
        storage.add_transaction(
            db,
            "credit",
            Decimal("-5.00"),
            "restaurants",
            "Coffee",
            DAY,
        )

    assert storage.load_transactions(db) == []


def test_fraction_of_a_cent_is_refused(db):
    """An amount with more than two decimals cannot be saved."""
    db.add(Account(name="checking"))
    db.commit()

    with pytest.raises(
        ValueError,
        match="more than two decimals",
    ):
        storage.add_transaction(
            db,
            "checking",
            Decimal("-1.005"),
            "restaurants",
            "Coffee",
            DAY,
        )

    assert storage.load_transactions(db) == []


def test_import_csv(db, tmp_path):
    """Transactions are imported from CSV into the database."""
    csv_file = tmp_path / "transactions.csv"
    csv_file.write_text(
        "date,account,description,category,amount\n"
        "2026-03-01,checking,Salary,salary,2000.00\n"
        "2026-03-02,checking,Groceries,groceries,-50.00\n"
    )

    count = storage.import_csv(db, csv_file)
    transactions = storage.load_transactions(db)

    assert count == 2
    assert len(transactions) == 2
    assert transactions[0].amount == Decimal("2000.00")
    assert transactions[1].amount == Decimal("-50.00")
