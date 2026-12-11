# Changelog

## 0.2.1 — 2026-12-10

- **Connecting from ChatGPT works in one click.** After you sign in, ReceiptCal now returns you to ChatGPT through a short "Connected" page instead of a redirect that Chrome could drop, which made people click Connect twice and see "Connection expired". The token endpoint also accepts ChatGPT's signed client assertion (`private_key_jwt`). These are server changes on `mcp.receiptcal.com`; the plugin files only change version.
- **Honest tool hints:** `resolve_barcode` and `get_product_quality` look barcodes up in Open Food Facts, so they are now marked as reaching an outside system (`openWorldHint: true`).

## 0.2.0 — 2026-12-09

- **Photos in ChatGPT:** `prepare_analyze_receipt_image` and `prepare_log_meal_photo` take a receipt or food photo attached in the chat (`openai/fileParams`), up to 4 MB, checked by its bytes. In hosts that can't pass files, the assistant reads the photo and uses `prepare_analyze_receipt_text` or `prepare_log_recognized_food`.
- **Grocery lists:** `get_grocery_list` reads a list by id; `prepare_create_grocery_list` is offered on the hosted server now that grocery baskets are live.
- **Describe food to log it:** `prepare_log_recognized_food` no longer needs a camera scan id.
- **Store-ready manifests:** OpenAI OAuth (CIMD) settings in `mcp.json`, listing, review and publication fields in `plugin.json`, dark icons, and a support URL.

Relicensed from MIT to the Apache License 2.0 and added NOTICE, TRADEMARKS.md and CITATION.cff. Releases up to and including 0.1.0 remain available under MIT. Contributions now require a DCO sign-off.

## 0.1.0 — 2026-10-06

First public developer release: portable Agent Plugins manifest, Codex/Claude compatibility manifests and GitHub marketplaces; typed MCP connector source, capability schemas and synthetic regression tests; MIT license and contribution/security guidance. Hosted OAuth connection and optional local stdio development remain distinct. V6 service capabilities may remain unavailable until rollout. No app/backend source or private Git history is included.
