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
import { buildPstackCodex, readPstackFiles } from "./pstack-codex.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CODEX_ROOT = join(ROOT, "codex");
const MARKETPLACE_NAME = "pstack-for-codex";
const COMMAND = "node scripts/generate-pstack-codex.mjs";
const STATS_START = "<!-- pstack-generated-stats:start -->";
const STATS_END = "<!-- pstack-generated-stats:end -->";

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

function buildMarketplace() {
  return {
    name: MARKETPLACE_NAME,
    interface: { displayName: "PStack for Codex" },
    plugins: [{
      name: "pstack",
      source: { source: "local", path: "./codex/plugins/pstack" },
      policy: { installation: "AVAILABLE", authentication: "ON_USE" },
      category: "Developer Tools",
    }],
  };
}

function buildReadme(pluginFiles) {
  const readmePath = join(ROOT, "README.md");
  const readme = readFileSync(readmePath, "utf8");
  const start = readme.indexOf(STATS_START);
  const end = readme.indexOf(STATS_END);
  if (start < 0 || end < start) throw new Error("README is missing the generated PStack stats section");

  const source = readPstackFiles(join(ROOT, "pstack"));
  const sourceSkills = [...source.keys()]
    .map((path) => path.match(/^skills\/([a-z0-9-]+)\/SKILL\.md$/)?.[1])
    .filter(Boolean);
  const principles = sourceSkills.filter((name) => name.startsWith("principle-")).length;
  const playbooks = [...source.keys()]
    .filter((path) => /^skills\/poteto-mode\/playbooks\/[^/]+\.md$/.test(path)).length;
  const codexSkills = [...pluginFiles.keys()]
    .filter((path) => /^skills\/[a-z0-9-]+\/SKILL\.md$/.test(path)).length;
  const pin = JSON.parse(readFileSync(join(ROOT, "codex/pstack/upstream.json"), "utf8"));
  const manifest = JSON.parse(pluginFiles.get(".codex-plugin/plugin.json").bytes);
  const rows = [
    "| 项目 | 当前状态 |",
    "| --- | --- |",
    `| Cursor 官方 PStack | \`${pin.version}\` |`,
    `| Codex 插件 | \`${manifest.version}\` |`,
    `| Skills | 上游 ${sourceSkills.length} 个，Codex 发行包 ${codexSkills} 个 |`,
    `| Playbooks | ${playbooks} 个 |`,
    `| 工程原则 | ${principles} 个 |`,
  ].join("\n");

  return Buffer.from(
    `${readme.slice(0, start + STATS_START.length)}\n${rows}\n${readme.slice(end)}`,
  );
}

function check(expected, marketplace, pluginFiles) {
  const rootMarketplacePath = join(ROOT, ".agents", "plugins", "marketplace.json");
  const actualPaths = [
    ...walk(join(CODEX_ROOT, "plugins")),
    rootMarketplacePath,
    join(ROOT, "README.md"),
  ].filter(existsSync);
  const actual = new Map(
    actualPaths.map((path) => [relative(ROOT, path), onDisk(path)]),
  );
  const wanted = new Map(expected);
  wanted.set(relative(ROOT, rootMarketplacePath), {
    bytes: Buffer.from(`${JSON.stringify(marketplace, null, 2)}\n`),
    mode: 0o644,
  });
  wanted.set("README.md", { bytes: buildReadme(pluginFiles), mode: 0o644 });
  const drift = [...new Set([...wanted.keys(), ...actual.keys()])]
    .sort()
    .filter((path) => {
      const want = wanted.get(path);
      const have = actual.get(path);
      return !want || !have || !want.bytes.equals(have.bytes) || want.mode !== have.mode;
    });

  if (drift.length) {
    for (const path of drift.slice(0, 30)) console.log(path);
    console.log(`PStack for Codex is out of date. Run \`${COMMAND}\` and review the result.`);
    process.exitCode = 1;
    return;
  }
  console.log(`PStack for Codex is current: ${expected.size} plugin files, one marketplace entry.`);
}

const pluginFiles = buildPstackCodex(ROOT);
const generated = new Map(
  [...pluginFiles].map(([path, file]) => [`codex/plugins/pstack/${path}`, file]),
);
const marketplace = buildMarketplace();
const rootMarketplacePath = join(ROOT, ".agents", "plugins", "marketplace.json");
generated.set("README.md", { bytes: buildReadme(pluginFiles), mode: 0o644 });

if (process.argv.includes("--check")) {
  check(generated, marketplace, pluginFiles);
} else {
  const generatedPlugins = join(CODEX_ROOT, "plugins");
  rmSync(generatedPlugins, { recursive: true, force: true });
  for (const [path, { bytes, mode }] of generated) {
    const output = join(ROOT, path);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, bytes);
    chmodSync(output, mode);
  }
  mkdirSync(dirname(rootMarketplacePath), { recursive: true });
  writeFileSync(rootMarketplacePath, `${JSON.stringify(marketplace, null, 2)}\n`);
  console.log(`Generated PStack for Codex from ${pluginFiles.size} source files and refreshed README stats.`);
}
