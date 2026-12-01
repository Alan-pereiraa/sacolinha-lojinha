# Architecture Decision Records

One file per decision that is expensive to reverse or that someone might be tempted to undo.

File name: `NNNN-short-title.md`. Never edit an accepted ADR's decision; write a new one that
supersedes it.

Template:

```markdown
# NNNN. Title

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD

## Context
What forces are at play.

## Decision
What we chose.

## Consequences
What gets easier, what gets harder.
```

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-english-code-portuguese-ui.md) | English code, Portuguese UI | accepted |
| [0002](0002-evolution-api-for-whatsapp.md) | Evolution API for WhatsApp | accepted |
| [0003](0003-barcode-detector.md) | `barcode-detector` for scanning | accepted |
| [0004](0004-supabase-rls-and-rpc.md) | Supabase with RLS and RPC for atomic writes | accepted |
| [0005](0005-demo-mode.md) | Demo mode without Supabase | accepted |
| [0006](0006-unit-tests-for-domain-rules.md) | Unit tests for domain rules only | accepted |
| [0007](0007-keep-unstable-cache-no-client-cache-library.md) | Keep `unstable_cache`, no client cache library | accepted |
