import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { syncPstack } from "../sync-pstack.mjs";

const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "pipe"] }).toString();
const commit = (cwd) => {
  git(cwd, "add", "--all");
  git(cwd, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "Fixture");
  return git(cwd, "rev-parse", "HEAD").trim();
};
const put = (cwd, path, text) => {
  const file = join(cwd, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const get = (cwd, path) => readFileSync(join(cwd, path), "utf8");

test("sync ignores other plugins, rebases a clean update, and preserves a conflicting port", (t) => {
  const temp = mkdtempSync(join(tmpdir(), "pstack-sync-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const remote = join(temp, "remote");
  const port = join(temp, "port");
  const adapter = join(temp, "adapter");
  for (const path of [remote, port, adapter]) {
    mkdirSync(path);
    git(path, "init", "--quiet", "--initial-branch=main");
  }
  const manifest = "pstack/.cursor-plugin/plugin.json";
  const skill = "pstack/skill.md";
  const pinPath = "codex/pstack/upstream.json";
  const patchPath = "codex/pstack/port.patch";
  put(remote, manifest, '{"version":"1.0.0"}\n');
  put(remote, skill, "Cursor workers\n\nUse a feature playbook.\n");
  const head = commit(remote);
  cpSync(join(remote, "pstack"), join(port, "pstack"), { recursive: true });
  cpSync(join(remote, "pstack"), adapter, { recursive: true });
  commit(adapter);
  put(adapter, "skill.md", "Codex workers\n\nUse a feature playbook.\n");
  put(port, patchPath, git(adapter, "diff", "--binary", "--full-index"));
  const pin = {
    repository: "https://github.com/cursor/plugins.git", subdirectory: "pstack",
    commit: head, tree: git(remote, "rev-parse", "HEAD:pstack").trim(), version: "1.0.0",
  };
  put(port, pinPath, JSON.stringify(pin));
  commit(port);
  const options = { upstream: remote, apply: true };

  put(remote, "another-plugin/README.md", "Changed\n");
  commit(remote);
  assert.equal(syncPstack(port, options).status, "current");
  assert.equal(get(port, pinPath), JSON.stringify(pin));

  put(remote, manifest, '{"version":"1.0.1"}\n');
  put(remote, "pstack/new-workflow.md", "New workflow\n");
  const compatible = commit(remote);
  assert.equal(syncPstack(port, { ...options, apply: false }).status, "available");
  assert.equal(get(port, pinPath), JSON.stringify(pin));
  assert.equal(syncPstack(port, options).status, "updated");
  assert.equal(JSON.parse(get(port, pinPath)).commit, compatible);
  assert.match(get(port, patchPath), /\+Codex workers/);
  assert.equal(get(port, "pstack/new-workflow.md"), "New workflow\n");
  commit(port);

  put(remote, skill, "New upstream workers\n\nUse a feature playbook.\n");
  commit(remote);
  const result = syncPstack(port, options);
  assert.equal(result.status, "conflict");
  assert.match(result.details, /skill\.md/);
  assert.equal(git(port, "status", "--porcelain"), "");
  assert.equal(JSON.parse(get(port, pinPath)).commit, compatible);
});
