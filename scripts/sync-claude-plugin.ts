// Builds claude-plugin/, the folder submitted to the Claude directory, from the
// root manifest, MCP entry and skills. With --check it fails instead of writing.
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "claude-plugin");
const check = process.argv.includes("--check");

async function expected(): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  const manifest = JSON.parse(await readFile(join(root, ".claude-plugin/plugin.json"), "utf8")) as Record<string, unknown>;
  manifest.icon = "./.claude-plugin/icon.png";
  files.set(".claude-plugin/plugin.json", Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
  files.set(".claude-plugin/icon.png", await readFile(join(root, "assets/app-icon.png")));
  files.set(".mcp.json", await readFile(join(root, ".mcp.json")));
  files.set("LICENSE", await readFile(join(root, "LICENSE")));
  for (const entry of await readdir(join(root, "skills"), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files.set(relative(root, path), await readFile(path));
  }
  return files;
}

const files = await expected();
if (check) {
  const drift: string[] = [];
  for (const [path, content] of files) {
    const actual = await readFile(join(target, path)).catch(() => undefined);
    if (!actual || !actual.equals(content)) drift.push(path);
  }
  const present = (await readdir(target, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => relative(target, join(entry.parentPath, entry.name)))
    .filter((path) => path !== "README.md" && !files.has(path));
  if (drift.length || present.length) {
    console.error(`claude-plugin/ is out of date (${[...drift, ...present.map((p) => `extra ${p}`)].join(", ")}). Run: npm run sync:claude-plugin`);
    process.exit(1);
  }
  console.log("claude-plugin/ matches the root manifest, MCP entry and skills.");
} else {
  await rm(join(target, ".claude-plugin"), { recursive: true, force: true });
  await rm(join(target, "skills"), { recursive: true, force: true });
  for (const [path, content] of files) {
    await mkdir(dirname(join(target, path)), { recursive: true });
    await writeFile(join(target, path), content);
  }
  console.log(`Synced ${files.size} files into claude-plugin/.`);
}
