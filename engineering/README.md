# Engineering Showcase

Selected source-backed, sanitized modules from independent private projects. Each sample is isolated from the original operational systems and uses synthetic inputs.

| Project | Evidence | Boundaries |
|---|---|---|
| [AI Agent Gateway](ai-agent/) | Model routing, sensitive-input policy, read-only tool dispatch, injectable provider, failure handling | Offline demo; no live AI, Telegram credentials, account access or private notes |
| [Accounting Engine](accounting/) | Decimal arithmetic, paired journal validation, balance sheet, income statement, cash-flow and equity reconciliation | Synthetic records only; not audited accounting software |
| [Market Analytics](market-analytics/) | EMA, RSI and ATR calculation modules, deterministic numerical tests | No market feed, trading signals, private wallets or orders |

These are curated adaptations of existing projects, not publication of entire private repositories or their Git histories. No production claims are made. The original private systems remain separate.

## Flagship engineering plans

- [Alberth ERP architecture and release gates](../docs/ALBERTH_ERP_ENGINEERING_PLAN.md)
- [AI Agent Gateway architecture and safety](../docs/AI_AGENT_GATEWAY_ARCHITECTURE.md)
- [Shared ERP + AI Agent delivery roadmap](../docs/ENGINEERING_ROADMAP_ERP_AI.md)

## Reproduce

```bash
node --test engineering/ai-agent/gateway.test.mjs
python -m unittest discover -s engineering/accounting -p 'test_*.py'
python -m unittest discover -s engineering/market-analytics -p 'test_*.py'
```

Use Node.js 22+ and Python 3.12+. No third-party dependencies, accounts or API keys needed. See [workflow results](https://github.com/farrellalberth-hue/alberth/actions/workflows/engineering-showcase.yml) for recorded execution, not assumed success.

## ERP PostgreSQL inventory lab

[Source, setup and integration tests](erp-postgres/) — a standalone synthetic PostgreSQL backend vertical slice with atomic stock updates, durable idempotency and restricted database permissions. Not a complete or deployed ERP.
