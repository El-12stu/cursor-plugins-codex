import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cwd = mkdtempSync(join(tmpdir(), "pstack-watch-pr-"));
try {
  cpSync(new URL("../codex/plugins/pstack/skills/poteto-mode/scripts", import.meta.url), cwd, {
    recursive: true,
  });
  for (const args of [["install", "--frozen-lockfile"], ["test", "watch-pr"], ["run", "typecheck"]]) {
    execFileSync("bun", args, { cwd, stdio: "inherit" });
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
