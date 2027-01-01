import { execFileSync } from "node:child_process";
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REMOTE = "https://github.com/cursor/plugins.git";
const LARGE = 64 * 1024 * 1024;
const exec = (cwd, command, args, input) =>
  execFileSync(command, args, { cwd, input, maxBuffer: LARGE, stdio: ["pipe", "pipe", "pipe"] });
const git = (cwd, ...args) => exec(cwd, "git", args);
const rev = (cwd, ref) => git(cwd, "rev-parse", ref).toString().trim();
const copyFilter = (path) => !/(?:^|\/)(?:\.git|node_modules|\.DS_Store)$/.test(path);
const pinFile = "codex/pstack/upstream.json";
const portFile = "codex/pstack/port.patch";

function empty(directory, keep = () => false) {
  for (const name of readdirSync(directory)) {
    if (!keep(name)) rmSync(join(directory, name), { recursive: true, force: true });
  }
}

export function syncPstack(root, { apply = false, upstream = REMOTE, ref = "refs/heads/main" } = {}) {
  const path = (...parts) => join(root, ...parts);
  const pin = JSON.parse(readFileSync(path(pinFile)));
  if (pin.repository !== REMOTE || pin.subdirectory !== "pstack"
      || !/^[a-f0-9]{40}$/.test(pin.commit) || !/^[a-f0-9]{40}$/.test(pin.tree)) {
    throw new Error("Invalid pstack upstream pin");
  }
  const scratch = mkdtempSync(join(tmpdir(), "pstack-sync-"));
  try {
    const checkout = join(scratch, "upstream");
    mkdirSync(checkout);
    git(checkout, "init", "--quiet");
    git(checkout, "remote", "add", "origin", upstream);
    git(checkout, "fetch", "--quiet", "--no-tags", "--depth=1", "--filter=blob:none", "origin", ref);
    const commit = rev(checkout, "FETCH_HEAD");
    const tree = rev(checkout, `${commit}:pstack`);
    if (tree === pin.tree) return { status: "current", version: pin.version, commit, tree };
    const version = JSON.parse(
      git(checkout, "show", `${commit}:pstack/.cursor-plugin/plugin.json`),
    ).version;
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version)) {
      throw new Error("Upstream has no supported pstack version");
    }
    if (!apply) return { status: "available", version, commit, tree };
    if (git(root, "status", "--porcelain", "--ignored", "--", "pstack", pinFile, portFile).length) {
      throw new Error("Clean the pstack source and port paths before syncing, including ignored files");
    }
    const entries = git(checkout, "ls-tree", "-rz", tree).toString().split("\0").filter(Boolean);
    for (const entry of entries) {
      const match = entry.match(/^100(?:644|755) blob [a-f0-9]{40}\t([a-z0-9._/()@ +,-]+)$/i);
      if (!match || match[1].split("/").some((part) =>
        [".", "..", ".git", ".github", "node_modules", ".DS_Store"].includes(part))) {
        throw new Error(`Upstream pstack contains an unsupported path or file type: ${JSON.stringify(entry)}`);
      }
    }
    const port = join(scratch, "port");
    const source = join(scratch, "source");
    cpSync(path("pstack"), port, { recursive: true, filter: copyFilter });
    git(port, "init", "--quiet");
    git(port, "add", "--force", "--all");
    if (git(port, "write-tree").toString().trim() !== pin.tree) {
      throw new Error("Local pstack files do not match the pinned upstream tree");
    }
    mkdirSync(source);
    exec(source, "tar", ["-xf", "-"], git(checkout, "archive", tree));
    empty(port, (name) => name === ".git");
    cpSync(source, port, { recursive: true });
    git(port, "add", "--force", "--all");
    if (git(port, "write-tree").toString().trim() !== tree) {
      throw new Error("Exported upstream pstack does not match the fetched tree");
    }

    try {
      git(port, "apply", "--3way", "--index", "--whitespace=nowarn", path(portFile));
    } catch (error) {
      return {
        status: "conflict", version, commit, tree,
        details: error.stderr?.toString().split("\n")
          .filter((line) => /conflict|error:|cannot apply/i.test(line)).join("\n").trim(),
      };
    }
    const patch = git(port, "diff", "--cached", "--no-ext-diff", "--binary",
      "--full-index", "--no-renames", tree);
    if (!patch.length) throw new Error("The rebased Codex port is empty");
    empty(path("pstack"));
    cpSync(source, path("pstack"), { recursive: true });
    writeFileSync(path(portFile), patch);
    writeFileSync(path(pinFile), `${JSON.stringify({ ...pin, commit, tree, version }, null, 2)}\n`);
    return { status: "updated", version, commit, tree };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = new Set(process.argv.slice(2));
  if ([...options].some((arg) => !["--apply", "--json"].includes(arg))) {
    throw new Error("Usage: node scripts/sync-pstack.mjs [--apply] [--json]");
  }
  const result = syncPstack(ROOT, { apply: options.has("--apply") });
  console.log(options.has("--json") ? JSON.stringify(result) :
    `pstack ${result.version}: ${result.status} (${result.commit})${result.details ? `\n${result.details}` : ""}`);
  if (result.status === "conflict") process.exitCode = 2;
}
