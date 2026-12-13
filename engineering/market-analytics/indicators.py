"""Selected numerical indicators from a private scanner; no live feeds or strategy rules."""
def ema(values: list[float], period: int) -> list[float | None]:
    if not isinstance(period, int) or isinstance(period, bool) or period < 1:
        raise ValueError('period must be a positive integer')
    out = [None] * len(values)
    if len(values) < period:
        return out
    seed = sum(values[:period]) / period
    out[period - 1] = seed
    alpha = 2 / (period + 1)
    prev = seed
    for i in range(period, len(values)):
        prev = values[i] * alpha + prev * (1 - alpha)
        out[i] = prev
    return out

def rsi(values: list[float], period: int = 14) -> list[float | None]:
    if not isinstance(period, int) or isinstance(period, bool) or period < 1:
        raise ValueError('period must be a positive integer')
    out = [None] * len(values)
    if len(values) <= period:
        return out
    gains, losses = [], []
    for i in range(1, period + 1):
        d = values[i] - values[i - 1]
        gains.append(max(d, 0))
        losses.append(max(-d, 0))
    avg_gain = sum(gains) / period
    avg_loss = sum(losses) / period
    rs = avg_gain / avg_loss if avg_loss else float("inf")
    out[period] = 50.0 if avg_gain == 0 and avg_loss == 0 else 100 - 100 / (1 + rs)
    for i in range(period + 1, len(values)):
        d = values[i] - values[i - 1]
        gain, loss = max(d, 0), max(-d, 0)
        avg_gain = (avg_gain * (period - 1) + gain) / period
        avg_loss = (avg_loss * (period - 1) + loss) / period
        rs = avg_gain / avg_loss if avg_loss else float("inf")
        out[i] = 50.0 if avg_gain == 0 and avg_loss == 0 else 100 - 100 / (1 + rs)
    return out

def atr(bars: list[dict], period: int = 14) -> list[float | None]:
    if not isinstance(period, int) or isinstance(period, bool) or period < 1:
        raise ValueError('period must be a positive integer')
    out = [None] * len(bars)
    if len(bars) <= period:
        return out
    tr = [0.0]
    for i in range(1, len(bars)):
        h, l = bars[i]["high"], bars[i]["low"]
        pc = bars[i - 1]["close"]
        tr.append(max(h - l, abs(h - pc), abs(l - pc)))
    seed = sum(tr[1:period + 1]) / period
    out[period] = seed
    prev = seed
    for i in range(period + 1, len(bars)):
        prev = (prev * (period - 1) + tr[i]) / period
        out[i] = prev
    return out
