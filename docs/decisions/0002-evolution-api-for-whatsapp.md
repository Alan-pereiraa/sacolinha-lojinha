# 0002. Evolution API for WhatsApp

- Status: accepted
- Date: 2026-11-15

## Context

Resellers sell through WhatsApp groups and need to broadcast new arrivals and send payment
reminders. The official WhatsApp Cloud API charges per conversation, requires Meta business
verification and message templates, and does not post to groups.

## Decision

Use Evolution API v2 (open source, self-hosted) with the `WHATSAPP-BAILEYS` connection, where
each store links its own number by scanning a QR code.

## Consequences

- Free, supports groups, simple onboarding for resellers.
- Unofficial: automated sending is against WhatsApp terms and numbers can be banned. Mitigated
  by a 15-item limit per broadcast, 3–7 s random delays, and recommending a store-only number.
- Needs an always-on server outside Vercel (VPS).
- Evolution API also supports the official Cloud API, so a future switch keeps the same client.
