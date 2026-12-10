# Store submission kit (0.2.0)

Copy-ready answers for the ChatGPT plugin directory and the Claude directory. Field rules were checked against the official docs on 2026-12-09 (sources at the end). Never put passwords, tokens or reviewer credentials in this file, the repository or the ZIP.

## Before you submit

1. **Deploy the hosted server.** Both stores scan `https://mcp.receiptcal.com/mcp`. The live `receiptcal-mcp` Worker dates from 2026-09-02 and lacks the photo and grocery-list tools. Deploy it after ReceiptCal PR #176 merges.
2. **Merge this repository's 0.2.0 PR** and tag `v0.2.0`. The Claude plugin bundle is read from GitHub.
3. **Have the reviewer account ready.** Its credentials are kept only in App Store Connect. It needs sample meals and pantry items, and it must sign in without MFA, email codes or magic links.

## ChatGPT plugin directory

Portal: <https://platform.openai.com/plugins> → **Upload new or existing plugin**. Submitting needs a verified organization (Settings → General) and the org owner role or "Apps Management Write".

| Step | What to enter |
| --- | --- |
| Package | `receiptcal-plugin-0.2.0-openai.zip`: `plugin.json`, `mcp.json`, `skills/` and `assets/` at the root. Build it with `npm run package:openai`. |
| Listing | Read from `plugin.json` → `extensions.com.openai.interface`: name "ReceiptCal", subtitle "Automatic food logging", description, 3 starter prompts, icons, brand colours, and the website, support, privacy and terms URLs. |
| Category | **Healthcare**. OpenAI accepts only OpenAI accepts only Productivity, Creativity, Developer Tools, Business & Operations, Data & Analytics, Communication, Education & Research, Security, Finance, Healthcare, Travel, Entertainment or Other. Its checker flags **Other** for ReceiptCal and asks for the fitting category. |
| MCP server | `https://mcp.receiptcal.com/mcp`, OAuth with client mode **CIMD** (read from `mcp.json`). The server returns `iss` (RFC 9207), so ChatGPT uses `https://chatgpt.com/connector_platform_oauth_redirect`. Client registration accepts any redirect, so nothing needs allowlisting. |
| Domain verification | The Worker serves `OPENAI_APPS_CHALLENGE_TOKEN` at `/.well-known/openai-apps-challenge`. If the dashboard shows a different token, update that value in `receiptcal-mcp/wrangler.jsonc` and redeploy. |
| Tool scan | Expect 64 tools after the deploy. Every tool sets `readOnlyHint`, `destructiveHint` and `openWorldHint`. |
| Test cases | 5 positive and 3 negative, read from `plugin.json` → `review.test_cases`. |
| Demo video | `https://mcp.receiptcal.com/review-demo-0fe14f4ea9b1d20a.mp4` (from Sept 2026; it does not show photo logging). |
| Reviewer credentials | Enter them in the dashboard only: the reviewer account email and password, login URL `https://mcp.receiptcal.com/authorize` (reached through Connect). |
| Commerce | No. The hosted server does not create carts, place orders or take payments. |
| Countries | No restriction (`[]`). Narrow it in the dashboard if ReceiptCal is US-only. |
| Attestations | You answer these under **Submit for review**. |

**Review risks to watch:**

- **PHI policy:** meals, allergies and food preferences are sensitive. The privacy policy must cover categories, purposes, retention and controls.
- **The prepare → `confirm_action` pattern:** `confirm_action` only runs a write that was already offered as its own named tool and approved by the user. If a reviewer reads it as a generic executor, explain that.

## Claude directory

Portal: <https://claude.ai/directory/manage> → **Submit new**. You need a paid Claude plan.

### MCP connector

| Field | Answer |
| --- | --- |
| Server URL | `https://mcp.receiptcal.com/mcp` |
| Name | ReceiptCal |
| One-liner (≤200) | Your ReceiptCal food log in Claude: meals, nutrition, pantry, meal plans and grocery lists, with every change shown to you first. |
| Description (≤2000) | Use the `longDescription` in `plugin.json`. |
| Categories | Health & Fitness, Food, Lifestyle (use whichever exist) |
| Documentation | `https://receiptcal.com/developers/mcp/` |
| Privacy policy | `https://mcp.receiptcal.com/privacy` |
| Support | `https://receiptcal.com/support/` |
| Icon | `assets/app-icon.png` (1024 × 1024 PNG) |
| URL slug | `receiptcal` (it can't be changed after publishing) |
| Use cases | Summarize recent meals and nutrition; recommend meals from the pantry; plan dinners and draft a grocery list; log a receipt (pasted text, or a photo Claude reads); update food preferences and allergies. |
| Prerequisites | A ReceiptCal account, created in the iPhone app |
| Reads or writes | Both. Writes are staged as previews and run only after the user approves. |
| Company | ReceiptCal, `https://receiptcal.com` |
| Authentication | Always required. OAuth 2.1 with PKCE, using dynamic client registration and client ID metadata documents. The callback `https://claude.ai/api/mcp/auth_callback` and Claude Code's loopback callbacks are accepted. |
| Data handling | Own first-party API (`receiptcal.com`). **Personal health data:** you decide. Nutrition logs, allergies and food preferences are health-adjacent, so answering **yes** is the safer, honest choice. |
| Test & launch | Before confirming, run every tool once in a Claude custom connector with the reviewer account. Don't enter credentials in the portal; a reviewer will email you if they need access. |
| Compliance | 7 acknowledgments. Read each one before you tick it. |

### Plugin bundle (Claude Code)

| Field | Answer |
| --- | --- |
| Repository | `ReceiptCal/receiptcal-plugin` (public) |
| Plugin path | `./claude-plugin` (a clean folder generated by `npm run sync:claude-plugin`; the repository root holds a Node project, which the directory refuses from organizations that aren't Verified) |
| Branch or tag | `main` or `v0.2.0` |
| Updates | GitHub push webhook |
| Check first | `claude plugin validate .` passes with no warnings |
| Pairing | Pair it with the MCP connector listing above. Both use the same URL. |

## Sources

- OpenAI: <https://developers.openai.com/plugins/deploy/submission>, <https://developers.openai.com/plugins/plugin-guidelines>, <https://developers.openai.com/plugins/build/auth>
- Anthropic: <https://claude.com/docs/connectors/building/submission>, <https://claude.com/docs/connectors/building/review-criteria>, <https://claude.com/docs/connectors/building/authentication>, <https://claude.com/docs/plugins/submit>
