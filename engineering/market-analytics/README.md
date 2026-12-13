# Market Analytics — Public Engineering Sample

Pure Python numerical functions selected from a private market scanner: exponential moving average, Wilder-smoothed RSI and average true range. This extract omits trading strategy thresholds, exchange integrations, wallet data, API credentials and alert channels.

Run `python -m unittest discover -s engineering/market-analytics -p 'test_*.py'`. Tests use invented sequences, not market prices. The flat RSI case is explicitly defined as 50. Inputs must be ordered, finite numerical observations with valid bar fields; upstream validation, feed quality, backtesting and live execution are outside this sample. No predictive or investment-performance claims.
