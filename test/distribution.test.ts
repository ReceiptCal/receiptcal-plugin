import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
const json = async (path: string) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));

test("portable and compatibility distributions agree on version, license and endpoint", async () => {
  const pkg = await json("package.json");
  for (const path of ["plugin.json", ".codex-plugin/plugin.json", ".claude-plugin/plugin.json"]) {
    const manifest = await json(path);
    assert.equal(manifest.version, pkg.version);
    assert.equal(manifest.license, "Apache-2.0");
    assert.equal(manifest.repository, "https://github.com/ReceiptCal/receiptcal-plugin");
  }
  const portable = (await json("mcp.json")).mcpServers.receiptcal;
  const legacy = (await json(".mcp.json")).mcpServers.receiptcal;
  assert.equal(portable.type, "streamable-http");
  assert.equal(legacy.type, "http");
  assert.equal(portable.url, "https://mcp.receiptcal.com/mcp");
  assert.equal(legacy.url, portable.url);
  assert.deepEqual(Object.keys(portable).sort(), ["extensions", "type", "url"]);
  const auth = portable.extensions["com.openai"].auth;
  assert.equal(auth.type, "oauth");
  assert.deepEqual(auth.client, { mode: "cimd" });
  assert.equal(auth.resource, portable.url);
  for (const key of ["authorizationUrl", "tokenUrl"]) assert.match(auth[key], /^https:\/\/mcp\.receiptcal\.com\//);
  assert.deepEqual(Object.keys(legacy).sort(), ["type", "url"]);
});

test("marketplace entries resolve to this standalone plugin", async () => {
  const codex = await json(".agents/plugins/marketplace.json");
  const claude = await json(".claude-plugin/marketplace.json");
  assert.equal(codex.name, "receiptcal-plugins");
  assert.equal(claude.name, codex.name);
  assert.equal(codex.plugins[0].source.path, "./");
  assert.equal(claude.plugins[0].source, "./");
  assert.equal(codex.plugins[0].name, "receiptcal");
  assert.equal(claude.plugins[0].name, "receiptcal");
});

test("OpenAI listing fields fit the directory limits", async () => {
  const openai = (await json("plugin.json")).extensions["com.openai"];
  const listing = openai.interface;
  assert.ok(listing.displayName.length <= 30);
  assert.ok(listing.shortDescription.length <= 30);
  assert.ok(listing.longDescription.length <= 4000);
  for (const key of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) {
    assert.match(listing[key], /^https:\/\//, key);
  }
  assert.ok(listing.defaultPrompt.length <= 3 && listing.defaultPrompt.every((prompt: string) => prompt.length <= 128));
  assert.equal(openai.review.test_cases.positive.length, 5);
  assert.equal(openai.review.test_cases.negative.length, 3);
  assert.equal(JSON.stringify(openai).match(/password|test_credentials|reviewer_instructions/i), null);
});
