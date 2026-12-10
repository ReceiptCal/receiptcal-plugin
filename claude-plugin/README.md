# ReceiptCal for Claude

This folder is the ReceiptCal plugin as listed in the Claude directory. It holds
only what Claude reads: the plugin manifest, the hosted MCP server entry
(`https://mcp.receiptcal.com/mcp`) and the ReceiptCal skill.

ReceiptCal logs food from your receipts, so you type less. With this plugin you
can review meals and nutrition, log a meal from a receipt or a food photo, get
dinner ideas from your pantry, plan the week and draft a grocery list. You sign
in on ReceiptCal's own page, and every change is shown to you as a preview first.
Nothing is saved until you approve it.

You need a ReceiptCal account, created in the ReceiptCal iPhone app
([App Store](https://apps.apple.com/app/id6793719739)). Nutrition values are
estimates for everyday tracking, not medical advice.

Privacy: <https://mcp.receiptcal.com/privacy> · Support:
<https://receiptcal.com/support/>

## For maintainers

Edit the manifest, skill and MCP entry at the repository root, then run
`npm run sync:claude-plugin`. `npm run manifests:check` fails if this folder
drifts from the root.
