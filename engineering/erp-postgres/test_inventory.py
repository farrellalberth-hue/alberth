"""Integration tests against a disposable PostgreSQL server; no mocks or production data."""
import os
import subprocess
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from uuid import UUID

ORG = UUID(int=1)
OTHER = UUID(int=2)
ACTOR = UUID(int=11)
VIEWER = UUID(int=12)
PRODUCT = UUID(int=21)
KEY = UUID(int=31)


def sql(statement, app=False, ok=True):
    prefix = "SET ROLE erp_lab_app; " if app else ""
    result = subprocess.run(
        ["psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", prefix + statement],
        capture_output=True, text=True, timeout=20, check=False,
    )
    if ok is not None and (result.returncode == 0) != ok:
        raise AssertionError(f"Unexpected psql exit {result.returncode}: {result.stderr}")
    return result


def movement(key=KEY, kind="sale", qty=7, org=ORG, actor=ACTOR, product=PRODUCT):
    # All interpolation is from deterministic test constants, not user input.
    return f"SELECT erp_lab.post_movement('{org}','{actor}','{product}','{key}','{kind}',{qty});"


def scalar(statement):
    return sql(statement).stdout.strip()


class InventoryIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if (os.environ.get("ERP_LAB_TEST") != "1"
                or os.environ.get("PGDATABASE") != "erp_lab"
                or os.environ.get("PGHOST") not in ("127.0.0.1", "localhost")):
            raise RuntimeError("Tests require explicit opt-in and a disposable local erp_lab database")
        if scalar("SELECT current_database()") != "erp_lab":
            raise RuntimeError("Refusing to modify a non-lab database")

    def setUp(self):
        sql(f"""
        TRUNCATE erp_lab.movements, erp_lab.requests, erp_lab.inventory,
                 erp_lab.products, erp_lab.memberships, erp_lab.organizations;
        INSERT INTO erp_lab.organizations VALUES ('{ORG}','Synthetic A'), ('{OTHER}','Synthetic B');
        INSERT INTO erp_lab.memberships VALUES
          ('{ORG}','{ACTOR}','operator'), ('{ORG}','{VIEWER}','viewer');
        INSERT INTO erp_lab.products VALUES ('{ORG}','{PRODUCT}','DEMO-01'), ('{OTHER}','{PRODUCT}','DEMO-01');
        INSERT INTO erp_lab.inventory VALUES ('{ORG}','{PRODUCT}',0), ('{OTHER}','{PRODUCT}',0);
        """)
        # All nonzero opening stock is recorded through the movement ledger.
        self.assertEqual(sql(movement(key=UUID(int=100), kind="receipt", qty=10), app=True).stdout.strip(), "10")

    def balance(self):
        return int(scalar(f"SELECT quantity FROM erp_lab.inventory WHERE organization_id='{ORG}' AND product_id='{PRODUCT}'"))

    def count(self, table):
        assert table in ("requests", "movements")
        return int(scalar(f"SELECT count(*) FROM erp_lab.{table} WHERE organization_id='{ORG}'"))

    def assert_reconciled(self):
        net = int(scalar(f"SELECT coalesce(sum(delta),0) FROM erp_lab.movements WHERE organization_id='{ORG}' AND product_id='{PRODUCT}'"))
        self.assertEqual(self.balance(), net)
        self.assertEqual(self.count("requests"), self.count("movements"))

    def concurrent(self, *statements):
        barrier = threading.Barrier(len(statements))

        def call(statement):
            barrier.wait(timeout=10)
            return sql(statement, app=True, ok=None)

        with ThreadPoolExecutor(max_workers=len(statements)) as pool:
            return list(pool.map(call, statements))

    def test_receipt_and_sale_reconcile(self):
        self.assertEqual(sql(movement(kind="receipt", qty=5), app=True).stdout.strip(), "15")
        self.assertEqual(sql(movement(key=UUID(int=32), qty=4), app=True).stdout.strip(), "11")
        self.assertEqual(self.balance(), 11)
        self.assert_reconciled()

    def test_insufficient_stock_rolls_back_claim(self):
        sql(movement(qty=11), app=True, ok=False)
        self.assertEqual(self.balance(), 10)
        self.assertEqual(self.count("requests"), 1)
        # Same key can be retried because failed commands did not commit.
        sql(movement(qty=4), app=True)
        self.assertEqual(self.balance(), 6)
        self.assert_reconciled()

    def test_idempotent_retry_returns_original_balance(self):
        self.assertEqual(sql(movement(qty=3), app=True).stdout.strip(), "7")
        sql(movement(key=UUID(int=32), qty=1), app=True)
        self.assertEqual(sql(movement(qty=3), app=True).stdout.strip(), "7")
        self.assertEqual(self.balance(), 6)
        self.assertEqual(self.count("movements"), 3)
        self.assert_reconciled()

    def test_conflicting_idempotency_payload_is_rejected(self):
        sql(movement(qty=3), app=True)
        sql(movement(qty=2), app=True, ok=False)
        self.assertEqual(self.balance(), 7)
        self.assert_reconciled()

    def test_concurrent_sales_cannot_oversell(self):
        results = self.concurrent(movement(), movement(key=UUID(int=32)))
        self.assertEqual(sum(r.returncode == 0 for r in results), 1)
        self.assertTrue(any("insufficient stock" in r.stderr for r in results))
        self.assertEqual(self.balance(), 3)
        self.assertEqual(self.count("movements"), 2)
        self.assert_reconciled()

    def test_concurrent_duplicate_is_applied_once(self):
        results = self.concurrent(movement(qty=4), movement(qty=4))
        self.assertTrue(all(r.returncode == 0 for r in results))
        self.assertEqual([r.stdout.strip() for r in results], ["6", "6"])
        self.assertEqual(self.balance(), 6)
        self.assertEqual(self.count("movements"), 2)
        self.assert_reconciled()

    def test_cross_tenant_and_viewer_denied(self):
        for statement in (movement(org=OTHER), movement(actor=VIEWER), movement(actor=UUID(int=99))):
            result = sql(statement, app=True, ok=False)
            self.assertIn("not authorized", result.stderr)
        self.assertEqual(self.balance(), 10)
        self.assertEqual(scalar(f"SELECT quantity FROM erp_lab.inventory WHERE organization_id='{OTHER}'"), "0")

    def test_restricted_role_cannot_read_or_write_tables(self):
        for statement in ("SELECT * FROM erp_lab.inventory;",
                          "UPDATE erp_lab.inventory SET quantity=100;",
                          "DELETE FROM erp_lab.movements;",
                          "INSERT INTO erp_lab.memberships VALUES (NULL,NULL,NULL);"):
            result = sql(statement, app=True, ok=False)
            self.assertIn("permission denied", result.stderr)
        self.assert_reconciled()

    def test_invalid_input_rejected(self):
        for qty in (0, -1, 1000001):
            sql(movement(qty=qty), app=True, ok=False)
        sql(movement(kind="adjust"), app=True, ok=False)
        sql(movement(product=UUID(int=98)), app=True, ok=False)
        self.assertEqual(self.balance(), 10)
        self.assertEqual(self.count("requests"), 1)

    def test_outer_transaction_rollback(self):
        sql("BEGIN; " + movement(qty=4) + " ROLLBACK;", app=True)
        self.assertEqual(self.balance(), 10)
        self.assertEqual(self.count("requests"), 1)
        self.assert_reconciled()


if __name__ == "__main__":
    unittest.main(verbosity=2)
