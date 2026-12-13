# Accounting Engine — Public Engineering Sample

Selected deterministic accounting core adapted from an internal Python reporting prototype. Uses the Python standard library and Decimal arithmetic. Input is a chart-of-accounts CSV and paired debit/credit journal CSV; output is a draft statement dictionary.

- Validates account types, transaction references, amounts and duplicate records.
- Reconciles assets against liabilities plus equity, changes in equity and opening/closing cash.
- Excludes internal cash transfers from external cash flow.
- Includes input-file SHA-256 provenance. Hashes identify source bytes; they do not prove accuracy or authenticity.

Run `python -m unittest discover -s engineering/accounting -p 'test_*.py'` from the root. Tests generate entirely fictional CSV data in temporary directories.

This is an unaudited educational extract, not a complete general ledger or audited financial system. It supports paired entries and supplied classifications, not full multi-line postings, accrual policy, IFRS compliance or concurrent transaction processing. Original financial records, filenames, credentials and bot integration are excluded.
