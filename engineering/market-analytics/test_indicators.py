import unittest
from indicators import ema, rsi, atr

class IndicatorTests(unittest.TestCase):
    def test_ema_seed_and_update(self):
        self.assertEqual(ema([1, 2, 3, 4], 3), [None, None, 2.0, 3.0])
    def test_rsi_monotonic_and_flat(self):
        self.assertEqual(rsi([1, 2, 3, 4], 3)[-1], 100.0)
        self.assertEqual(rsi([4, 3, 2, 1], 3)[-1], 0.0)
        self.assertEqual(rsi([2, 2, 2, 2], 3)[-1], 50.0)
    def test_atr_true_range_and_wilder_update(self):
        bars = [{"high": 11, "low": 9, "close": 10},
                {"high": 13, "low": 11, "close": 12},
                {"high": 14, "low": 11, "close": 13},
                {"high": 15, "low": 13, "close": 14}]
        self.assertEqual(atr(bars, 2), [None, None, 3.0, 2.5])
    def test_invalid_period_and_short_history(self):
        for fn in (ema, rsi, atr):
            with self.assertRaises(ValueError):
                fn([], 0)
            self.assertEqual(fn([], 3), [])

if __name__ == "__main__":
    unittest.main()
