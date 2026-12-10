# ReceiptCal for Claude

This folder is the ReceiptCal plugin as listed in the Claude directory. It holds
only what Claude reads: the plugin manifest, the hosted MCP server entry
(`https://mcp.receiptcal.com/mcp`) and the ReceiptCal skill.

ReceiptCal logs food from your receipts, so you type less. With this plugin you
can review meals and nutrition, log a meal from a receipt or a food photo, get
dinner ideas from your pantry, plan the week and draft a grocery list. You sign
in on ReceiptCal's own page, and every change is shown to you as a preview first.
Nothing is saved until you approve it.

## What the tools can change

The tools change your ReceiptCal account only after you approve each change.

- **Add and edit:** log meals, and update your food profile, allergies,
  preferences, pantry, meal plans and grocery lists.
- **Delete:** permanently delete your ReceiptCal account and its data, delete a
  saved allergy or food-safety rule, or forget something ReceiptCal learned
  about your food.
- **Send:** send a message to the ReceiptCal planning assistant, or send a
  problem report to ReceiptCal support (your account identity and scan images
  are left out).
- **Never:** the tools cannot pay, place orders, publish or share anything with
  other people, or change who can access your account.

You need a ReceiptCal account, created in the ReceiptCal iPhone app
([App Store](https://apps.apple.com/app/id6793719739)). Nutrition values are
estimates for everyday tracking, not medical advice.

Privacy: <https://mcp.receiptcal.com/privacy> · Support:
<https://receiptcal.com/support/>

## For maintainers

Edit the manifest, skill and MCP entry at the repository root, then run
`npm run sync:claude-plugin`. `npm run manifests:check` fails if this folder
drifts from the root.
