import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MARKETPLACE = "cursor-plugins-codex";
const PLUGIN = `pstack@${MARKETPLACE}`;
const REPOSITORY = "https://github.com/El-12stu/cursor-plugins-codex.git";
const MANIFEST = "codex/plugins/pstack/.codex-plugin/plugin.json";
const PUBLISHED = "https://raw.githubusercontent.com/El-12stu/cursor-plugins-codex/refs/heads/main/" + MANIFEST;

function version(manifest) {
  if (manifest.name !== "pstack" || typeof manifest.version !== "string" ||
      !/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?\+codex\.[a-f0-9]{12}\.[a-f0-9]{12}$/i.test(manifest.version)) {
    throw new Error("Invalid published pstack manifest");
  }
  return manifest.version;
}

export async function updatePstackInstall({
  codex = "codex",
  command = (...args) => JSON.parse(execFileSync(codex, ["plugin", ...args, "--json"], {
    encoding: "utf8", timeout: 90_000, stdio: ["ignore", "pipe", "pipe"],
  })),
  published = async () => {
    const response = await fetch(PUBLISHED, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`Published pstack manifest: HTTP ${response.status}`);
    return response.json();
  },
  localManifest = (root) => JSON.parse(readFileSync(join(root, MANIFEST), "utf8")),
} = {}) {
  const listing = () => command("list", "--marketplace", MARKETPLACE).installed.find(
    (entry) => entry.pluginId === PLUGIN && entry.installed && entry.enabled,
  );
  const installed = listing();
  if (!installed) return { status: "inactive" };
  const marketplace = command("marketplace", "list").marketplaces.find((entry) => entry.name === MARKETPLACE);
  if (marketplace?.marketplaceSource?.sourceType !== "git" ||
      marketplace.marketplaceSource.source !== REPOSITORY) {
    throw new Error(`Register the published ${MARKETPLACE} Git marketplace before starting the updater`);
  }
  const target = version(await published());
  if (installed.version === target) return { status: "current", version: target };

  const refreshed = command("marketplace", "upgrade", MARKETPLACE);
  const root = refreshed.upgradedRoots?.[0];
  if (refreshed.errors?.length || !root || root !== marketplace.root) {
    throw new Error("Could not refresh the published pstack marketplace");
  }
  if (version(localManifest(root)) !== target) return { status: "retry" };
  const afterRefresh = listing();
  if (!afterRefresh) return { status: "inactive" };
  if (afterRefresh.version !== target) command("add", PLUGIN);
  if (listing()?.version !== target) throw new Error(`Codex did not activate pstack ${target}`);
  return { status: "updated", version: target };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await updatePstackInstall({ codex: process.argv[2] });
    if (result.status === "updated" || process.env.PSTACK_UPDATE_VERBOSE === "1") {
      console.log(new Date().toISOString(), JSON.stringify(result));
    }
  } catch (error) {
    console.error(new Date().toISOString(), error.message);
    process.exitCode = 1;
  }
}
