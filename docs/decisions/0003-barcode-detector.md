# 0003. `barcode-detector` for scanning

- Status: accepted
- Date: 2026-11-15

## Context

Checkout depends on scanning supplier labels with the phone camera. The native
`BarcodeDetector` API exists on Chrome/Android but not on iOS Safari or Firefox.

## Decision

Use the `barcode-detector` package: it uses the native API when available and falls back to
ZXing-C++ compiled to WebAssembly.

## Consequences

- Works on iPhone and Android without a native app.
- The WASM fallback adds download size; load the reader only on the checkout screen.
- Camera requires HTTPS or localhost; local phone testing uses `next dev --experimental-https`.
