import assert from "node:assert/strict";
import { test } from "node:test";
import { updatePstackInstall } from "../update-pstack-install.mjs";

const old = "0.15.50+codex.123456789abc.123456789abc";
const next = "0.15.51+codex.143456789abc.123456789abc";
const id = "pstack@cursor-plugins-codex";

function fixture({ installed = old, checkout = next, enabled = true, remote = true } = {}) {
  const root = "/codex/cache/marketplace";
  const mutations = [];
  const result = updatePstackInstall({
    published: async () => ({ name: "pstack", version: next }),
    localManifest: (path) => {
      assert.equal(path, root);
      return { name: "pstack", version: checkout };
    },
    command(...args) {
      switch (args.join(" ")) {
        case "list --marketplace cursor-plugins-codex":
          return { installed: [{ pluginId: id, installed: true, enabled, version: installed }] };
        case "marketplace list":
          return { marketplaces: [{
            name: "cursor-plugins-codex", root,
            marketplaceSource: {
              source: "https://github.com/El-12stu/cursor-plugins-codex.git",
              sourceType: remote ? "git" : "local",
            },
          }] };
        case "marketplace upgrade cursor-plugins-codex":
          mutations.push("upgrade");
          return { upgradedRoots: [root], errors: [] };
        case `add ${id}`:
          mutations.push("add");
          installed = checkout;
          return {};
        default:
          throw new Error(`Unexpected command: ${args.join(" ")}`);
      }
    },
  });
  return { mutations, result };
}

test("local pstack follow installs a published version once and skips current or inactive installations", async () => {
  for (const [options, status, changes] of [
    [{}, "updated", ["upgrade", "add"]],
    [{ installed: next }, "current", []],
    [{ enabled: false }, "inactive", []],
    [{ checkout: old }, "retry", ["upgrade"]],
  ]) {
    const { result, mutations } = fixture(options);
    assert.equal((await result).status, status);
    assert.deepEqual(mutations, changes);
  }
  const { result, mutations } = fixture({ remote: false });
  await assert.rejects(result, /published .* Git marketplace/);
  assert.deepEqual(mutations, []);
});
