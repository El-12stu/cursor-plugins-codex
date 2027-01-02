import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildPstackCodex } from "../pstack-codex.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

test("pstack ships the latest router, bundled tools and explicit invocation", () => {
  const files = buildPstackCodex(root);
  const text = (path) => files.get(path).bytes.toString();
  const router = text("skills/poteto-mode/SKILL.md");
  const pin = JSON.parse(text("UPSTREAM.json"));
  const manifest = JSON.parse(text(".codex-plugin/plugin.json"));
  assert.ok(manifest.version.startsWith(`${pin.version}+codex.`));
  assert.equal(manifest.repository, "https://github.com/El-12stu/pstack-for-codex");
  assert.equal(manifest.homepage, "https://github.com/El-12stu/pstack-for-codex");
  assert.doesNotMatch(text("README.md"), /El-12stu\/cursor-plugins-codex/);
  assert.match(JSON.parse(text(".codex-plugin/plugin.json")).interface.defaultPrompt[0], /^\$pstack:poteto-mode /);
  assert.match(text("README.md"), /\$pstack:poteto-mode this pr/);
  assert.match(text("skills/poteto-help/SKILL.md"), /Type \$pstack:poteto-help/);
  assert.match(router, /worker\.md/);
  assert.doesNotMatch(router, /claude-opus|orchestrate\.md|pstack-models\.mdc/);
  assert.equal(files.has("skills/poteto-mode/playbooks/orchestrate.md"), false);
  assert.equal(files.has("skills/poteto-mode/scripts/check-plan.mjs"), false);
  assert.match(text("skills/no-prose/agents/openai.yaml"), /allow_implicit_invocation: false/);
  assert.match(text("skills/statechart/SKILL.md"), /Lean 4/);
  for (const path of [
    "skills/poteto-mode/worker.md",
    "skills/poteto-mode/scripts/watch-pr/watch-pr",
    "skills/make-bot-ui/scripts/bridge.mjs",
    "automations/benny/scripts/ledger.mjs",
    "codex-agents/poteto-agent.toml",
  ]) assert.ok(files.has(path), path);
  assert.equal(text("LICENSE"), readFileSync(new URL("../../pstack/LICENSE", import.meta.url), "utf8"));
});

test("pstack runtime links resolve inside the installed package", () => {
  const files = buildPstackCodex(root);
  const dirs = new Set();
  for (const path of files.keys()) {
    for (let dir = posix.dirname(path); dir !== "."; dir = posix.dirname(dir)) dirs.add(dir);
  }
  for (const [path, file] of files) {
    if (!path.endsWith(".md") || path.includes("/test/")) continue;
    const body = file.bytes.toString().replace(/^```[\s\S]*?^```.*$/gm, "");
    for (const [, href] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const relative = href.split(/[?#]/)[0];
      if (!relative || /^[a-z][a-z+.-]*:|^\//i.test(relative)) continue;
      const target = posix.normalize(posix.join(posix.dirname(path), relative)).replace(/\/$/, "");
      assert.ok(files.has(target) || dirs.has(target), `${path} links to missing ${href}`);
    }
  }
});
