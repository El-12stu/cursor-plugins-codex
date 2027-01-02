#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import addFormats from "ajv-formats";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPOSITORY = "https://github.com/El-12stu/pstack-for-codex";
const loadJSON = (path) => JSON.parse(readFileSync(path, "utf8"));
const marketplacePath = resolve(ROOT, ".agents/plugins/marketplace.json");
const sourceManifestPath = resolve(ROOT, "pstack/.cursor-plugin/plugin.json");
const sourceSchemaPath = resolve(ROOT, "schemas/plugin.schema.json");
const pinPath = resolve(ROOT, "codex/pstack/upstream.json");
const codexManifestPath = resolve(ROOT, "codex/plugins/pstack/.codex-plugin/plugin.json");

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validateSource = ajv.compile(loadJSON(sourceSchemaPath));
const sourceManifest = loadJSON(sourceManifestPath);
const marketplace = loadJSON(marketplacePath);
const pin = loadJSON(pinPath);
const codexManifest = loadJSON(codexManifestPath);
const errors = [];

if (!validateSource(sourceManifest)) {
  for (const error of validateSource.errors ?? []) {
    errors.push(`pstack/.cursor-plugin/plugin.json ${error.instancePath || "/"}: ${error.message}`);
  }
}
if (marketplace.name !== "pstack-for-codex") errors.push("marketplace name must be pstack-for-codex");
if (marketplace.plugins?.length !== 1 || marketplace.plugins[0]?.name !== "pstack") {
  errors.push("marketplace must expose exactly the pstack plugin");
} else if (marketplace.plugins[0].source?.path !== "./codex/plugins/pstack") {
  errors.push("marketplace must point pstack to ./codex/plugins/pstack");
}
if (sourceManifest.name !== "pstack" || sourceManifest.version !== pin.version) {
  errors.push("upstream manifest does not match codex/pstack/upstream.json");
}
if (codexManifest.name !== "pstack" || typeof codexManifest.version !== "string"
    || !codexManifest.version.startsWith(`${pin.version}+codex.`)) {
  errors.push("generated Codex manifest does not match the pinned upstream version");
}
if (codexManifest.repository !== REPOSITORY || codexManifest.homepage !== REPOSITORY) {
  errors.push("generated Codex manifest does not point to the PStack for Codex repository");
}

const publishedPlugins = readdirSync(resolve(ROOT, "codex/plugins"));
if (publishedPlugins.length !== 1 || publishedPlugins[0] !== "pstack") {
  errors.push(`codex/plugins must contain only pstack (found ${publishedPlugins.join(", ")})`);
}
if (!existsSync(resolve(ROOT, "codex/plugins/pstack/skills/poteto-mode/SKILL.md"))) {
  errors.push("generated package is missing poteto-mode");
}

if (errors.length) {
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.error(`\nPStack validation failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`PStack for Codex ${codexManifest.version} validated; the marketplace contains one plugin.`);
