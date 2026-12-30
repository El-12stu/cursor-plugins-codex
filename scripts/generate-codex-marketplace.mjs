#!/usr/bin/env node

import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildCodexEdition } from "./codex-marketplace.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CODEX_ROOT = join(ROOT, "codex");
const COMMAND = "node scripts/generate-codex-marketplace.mjs";

function walk(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function onDisk(path) {
  return {
    bytes: readFileSync(path),
    mode: statSync(path).mode & 0o111 ? 0o755 : 0o644,
  };
}

function check(expected, rootMarketplace) {
  const actualPaths = [
    ...walk(join(CODEX_ROOT, "plugins")),
    join(CODEX_ROOT, ".agents", "plugins", "marketplace.json"),
    join(CODEX_ROOT, "docs", "portability-report.json"),
  ].filter(existsSync);
  const actual = new Map(
    actualPaths.map((path) => [relative(CODEX_ROOT, path), onDisk(path)]),
  );
  const drift = [...new Set([...expected.keys(), ...actual.keys()])]
    .sort()
    .filter((path) => {
      const want = expected.get(path);
      const have = actual.get(path);
      return (
        !want ||
        !have ||
        !want.bytes.equals(have.bytes) ||
        want.mode !== have.mode
      );
    });

  if (drift.length > 0) {
    for (const path of drift.slice(0, 30)) console.log(`codex/${path}`);
    console.log(
      `Codex edition is out of date. Run \`${COMMAND}\` and review the generated report.`,
    );
    process.exitCode = 1;
    return;
  }

  const rootMarketplacePath = join(ROOT, ".agents", "plugins", "marketplace.json");
  const expectedRootMarketplace = Buffer.from(
    `${JSON.stringify(rootMarketplace, null, 2)}\n`,
  );
  if (
    !existsSync(rootMarketplacePath) ||
    !readFileSync(rootMarketplacePath).equals(expectedRootMarketplace)
  ) {
    console.log(".agents/plugins/marketplace.json");
    console.log(
      `Codex edition is out of date. Run \`${COMMAND}\` and review the generated report.`,
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `Codex edition is current: ${expected.size + 1} generated files, ${rootMarketplace.plugins.length} plugins.`,
  );
}

const result = buildCodexEdition(ROOT);
if (process.argv.includes("--check")) {
  check(result.files, result.rootMarketplace);
} else {
  const generatedPlugins = join(CODEX_ROOT, "plugins");
  rmSync(generatedPlugins, { recursive: true, force: true });
  for (const [relativePath, { bytes, mode }] of result.files) {
    const path = join(CODEX_ROOT, relativePath);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    chmodSync(path, mode);
  }
  const rootMarketplacePath = join(ROOT, ".agents", "plugins", "marketplace.json");
  mkdirSync(dirname(rootMarketplacePath), { recursive: true });
  writeFileSync(
    rootMarketplacePath,
    `${JSON.stringify(result.rootMarketplace, null, 2)}\n`,
  );
  console.log(
    `${result.marketplace.plugins.length} plugins generated; ${result.report.skippedCount} entries skipped for having no skills or MCP configuration.`,
  );
}
