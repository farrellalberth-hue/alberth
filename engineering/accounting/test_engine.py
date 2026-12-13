from datetime import date
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from engine import create_statements, money

ACCOUNTS = """kode,nama,kelompok,kas,arus_kas,subkelompok
100,Cash,ASET,YA,,
110,Reserve cash,ASET,YA,,
300,Capital,EKUITAS,TIDAK,PENDANAAN,
400,Sales,PENDAPATAN,TIDAK,OPERASI,
500,Expense,BEBAN,TIDAK,OPERASI,
"""
HEADER = "tanggal,akun_debit,akun_kredit,nominal,referensi_bukti,nomor_bukti,uraian\n"
ROWS = """2026-01-01,100,300,1000,SYNTHETIC-A,001,Opening capital
2026-01-02,100,400,200,SYNTHETIC-B,002,Sample revenue
2026-01-03,500,100,50,SYNTHETIC-C,003,Sample expense
2026-01-04,110,100,100,SYNTHETIC-D,004,Internal transfer
"""

class EngineTests(unittest.TestCase):
    def report(self, rows=ROWS, start="2026-01-01"):
        with TemporaryDirectory() as tmp:
            a, j = Path(tmp)/"accounts.csv", Path(tmp)/"journal.csv"
            a.write_text(ACCOUNTS, encoding="utf-8")
            j.write_text(HEADER + rows, encoding="utf-8")
            return create_statements(a, j, start, "2026-01-31")

    def test_reconciled_statements(self):
        r = self.report()
        self.assertEqual(r["neraca"]["total_aset"], Decimal("1150"))
        self.assertEqual(r["neraca"]["total_liabilitas_dan_ekuitas"], Decimal("1150"))
        self.assertEqual(r["laba_rugi"]["laba_bersih"], Decimal("150"))
        self.assertEqual(r["arus_kas"]["saldo_akhir"], Decimal("1150"))
        self.assertEqual(r["arus_kas"]["aktivitas"]["OPERASI"]["masuk"], Decimal("200"))
        self.assertEqual(r["arus_kas"]["aktivitas"]["OPERASI"]["keluar"], Decimal("50"))
        self.assertEqual(r["perubahan_ekuitas"]["ekuitas_akhir"], Decimal("1150"))

    def test_prior_balance_and_current_period(self):
        r = self.report(start="2026-01-02")
        self.assertEqual(r["arus_kas"]["saldo_awal"], Decimal("1000"))
        self.assertEqual(r["arus_kas"]["kenaikan_penurunan_bersih"], Decimal("150"))

    def test_duplicate_amount_scale_rejected(self):
        duplicate = "2026-01-01,100,300,1000.00,SYNTHETIC-A,001,Duplicate\n"
        with self.assertRaises(ValueError):
            self.report(ROWS + duplicate)

    def test_unknown_account_and_negative_amount_rejected(self):
        for bad in ("2026-01-05,999,100,1,SYNTHETIC-E,005,Invalid\n",
                    "2026-01-05,500,100,-1,SYNTHETIC-E,005,Invalid\n"):
            with self.assertRaises(ValueError):
                self.report(ROWS + bad)

    def test_decimal_validation(self):
        for bad in ("NaN", "Infinity", "1.001", True):
            with self.assertRaises(ValueError):
                money(bad)

if __name__ == "__main__":
    unittest.main()
