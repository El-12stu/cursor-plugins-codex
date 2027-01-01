import { spawnSync } from "node:child_process";
import { globSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";

const cases = [
  ...globSync("pstack/skills/*/scripts/test/*.test.ts").filter(
    (path) => !path.startsWith("pstack/skills/statechart/"),
  ),
  ...globSync("codex/plugins/pstack/skills/statechart/scripts/test/*.test.ts"),
].sort();
const result = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--test", ...cases], {
  env: { ...process.env, TMPDIR: realpathSync(tmpdir()) },
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
