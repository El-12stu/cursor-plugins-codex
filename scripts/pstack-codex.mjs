import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";

const ENTRY = /^skills\/([a-z0-9-]+)\/SKILL\.md$/;
const NOTE = "Before following this workflow, read [the Codex runtime contract](../../CODEX.md).";
const CURSOR_METADATA = /^(?:disable-model-invocation|mode|reminder|icon|color):.*\n/gm;
const CODEX_ADDITIONS = ["automate-maintainer", "automate-team"];
const CODEX_REPOSITORY = "https://github.com/El-12stu/pstack-for-codex";
const CURSOR_RUNTIME = /(?:~\/\.cursor\/|\.cursor\/(?:rules|skills|agents)\/|agent-transcripts\/|cloud_base_branch|run_in_background:\s*true|CURSOR_PLUGIN_ROOT)/;

export function readPstackFiles(directory, prefix = "") {
  const files = new Map();
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (item.name === ".git" || item.name === ".DS_Store" || item.name === "node_modules") continue;
    const path = join(directory, item.name);
    const relative = posix.join(prefix, item.name);
    if (item.isDirectory()) {
      for (const entry of readPstackFiles(path, relative)) files.set(...entry);
    } else if (item.isFile()) {
      files.set(relative, {
        bytes: readFileSync(path),
        mode: lstatSync(path).mode & 0o111 ? 0o755 : 0o644,
      });
    } else {
      throw new Error(`Unsupported pstack file: ${relative}`);
    }
  }
  return files;
}

export function buildPstackCodex(root) {
  const source = join(root, "pstack");
  const patch = join(root, "codex/pstack/port.patch");
  const pin = JSON.parse(readFileSync(join(dirname(patch), "upstream.json"), "utf8"));
  const upstream = readPstackFiles(source);
  if (JSON.parse(upstream.get(".cursor-plugin/plugin.json").bytes).version !== pin.version) {
    throw new Error("pstack source version does not match codex/pstack/upstream.json");
  }

  const temp = mkdtempSync(join(tmpdir(), "pstack-codex-"));
  let files;
  try {
    cpSync(source, temp, {
      recursive: true,
      filter: (path) => ![".git", ".DS_Store", "node_modules"].includes(posix.basename(path)),
    });
    execFileSync("git", ["apply", "--whitespace=nowarn", patch], { cwd: temp, stdio: "pipe" });
    files = readPstackFiles(temp);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  for (const path of [".cursor-plugin/plugin.json", ".gitignore", "docs/harness/claude-code.md", "plugin.json"]) {
    files.delete(path);
  }

  const add = (path, value) => files.set(path, { bytes: Buffer.from(value), mode: 0o644 });
  const skillNames = new Set([
    ...[...upstream.keys()].flatMap((path) => path.match(ENTRY)?.slice(1) ?? []),
    ...CODEX_ADDITIONS,
  ]);
  const expected = new Set(skillNames);
  for (const [path, file] of files) {
    const name = path.match(ENTRY)?.[1];
    if (!name) continue;
    if (!expected.delete(name)) throw new Error(`Unexpected pstack skill: ${name}`);
    const text = file.bytes.toString();
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!frontmatter || !frontmatter[1].split("\n").includes(`name: ${name}`)) {
      throw new Error(`Invalid pstack skill entry: ${path}`);
    }
    const body = text.slice(frontmatter[0].length).trimStart();
    add(path,
      `---\n${frontmatter[1].replace(CURSOR_METADATA, "")}\n---\n\n` +
      `${body.includes("../../CODEX.md") ? "" : `${NOTE}\n\n`}${body}`,
    );
    if (name !== "setup-pstack") {
      add(`skills/${name}/agents/openai.yaml`,
        "policy:\n  allow_implicit_invocation: false\n");
    }
  }
  if (expected.size) throw new Error(`Missing pstack skills: ${[...expected].join(", ")}`);

  for (const [path, file] of files) {
    if (!path.endsWith(".md") || path.includes("/test/")) continue;
    const body = file.bytes.toString();
    if (path !== "CODEX.md" && CURSOR_RUNTIME.test(body)) {
      throw new Error(`Port the Cursor-specific runtime instructions in pstack/${path} before publishing`);
    }
    const qualified = body.replace(/(?<![\w$])\$([a-z][a-z0-9-]*)(?![\w:-])/g,
      (mention, name) => skillNames.has(name) ? `$pstack:${name}` : mention);
    if (qualified !== body) files.set(path, { ...file, bytes: Buffer.from(qualified) });
  }

  const manifestPath = ".codex-plugin/plugin.json";
  const manifest = JSON.parse(files.get(manifestPath).bytes);
  manifest.homepage = CODEX_REPOSITORY;
  manifest.repository = CODEX_REPOSITORY;
  manifest.interface.websiteURL = CODEX_REPOSITORY;
  manifest.interface.defaultPrompt = [
    "$pstack:poteto-mode Use this workflow for my engineering task.",
    "$pstack:setup-pstack Configure the Codex model roles.",
    "$pstack:arena Compare independent approaches to this change.",
  ];
  add(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  for (const [path, file] of files) {
    if (!/\.(?:json|md)$/.test(path)) continue;
    const text = file.bytes.toString("utf8");
    const updated = text.replaceAll("cursor-plugins-codex", "pstack-for-codex");
    if (updated !== text) files.set(path, { ...file, bytes: Buffer.from(updated) });
  }
  const hash = createHash("sha256");
  for (const path of [...files.keys()].sort()) {
    const { mode, bytes } = files.get(path);
    hash.update(`${path}\0${mode}\0${bytes.length}\0`).update(bytes);
  }
  const digest = hash.digest("hex").slice(0, 12);
  manifest.version = `${pin.version}+codex.${pin.tree.slice(0, 12)}.${digest}`;
  add(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  add("UPSTREAM.json", `${JSON.stringify(pin, null, 2)}\n`);
  return files;
}
