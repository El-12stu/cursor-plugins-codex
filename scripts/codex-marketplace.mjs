import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { buildPstackCodex } from "./pstack-codex.mjs";

export const CODEX_MARKETPLACE_NAME = "cursor-plugins-codex";
export const CODEX_PLUGIN_VERSION = "0.1.0";

function walkFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walkFiles(path) : [path];
  });
}

const SKILL_ADAPTER_NOTE =
  "Codex host note: read `../../CODEX_ADAPTER.md` before following any Cursor-specific tool or UI instruction.";

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function toBuffer(value) {
  return Buffer.isBuffer(value) ? value : Buffer.from(value);
}

function titleFromReadme(path, fallback) {
  if (!existsSync(path)) return fallback;
  const match = readFileSync(path, "utf8").match(/^#\s+(.+?)\s*$/m);
  return match?.[1] ?? fallback;
}

function addText(files, path, text) {
  files.set(path, { bytes: toBuffer(text), mode: 0o644 });
}

function addSourceTree(files, sourcePath, outputPath, options = {}) {
  const {
    transform = (path, bytes) => bytes,
    include = () => true,
  } = options;

  if (!existsSync(sourcePath)) return;

  for (const name of readdirSync(sourcePath)) {
    if (name === ".DS_Store" || name === "node_modules") continue;
    const from = join(sourcePath, name);
    const relativePath = name;
    if (!include(relativePath, from)) continue;
    const to = join(outputPath, name);
    if (statSync(from).isDirectory()) {
      addSourceTree(files, from, to, {
        ...options,
        include: (childRelative, childPath) =>
          include(join(relativePath, childRelative), childPath),
      });
      continue;
    }

    const bytes = readFileSync(from);
    const transformed = transform(relativePath, bytes, from);
    files.set(to, {
      bytes: toBuffer(transformed),
      mode: statSync(from).mode & 0o111 ? 0o755 : 0o644,
    });
  }
}

function addSkills(files, sourcePath, outputPath) {
  addSourceTree(files, sourcePath, outputPath, {
    transform(relativePath, bytes, from) {
      if (basename(relativePath) !== "SKILL.md") return bytes;
      const text = bytes.toString("utf8");
      const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
      if (frontmatter) {
        const skillName = basename(dirname(from));
        const lines = frontmatter[1].split(/\r?\n/);
        const nameLine = lines.findIndex((line) => /^name\s*:/.test(line));
        if (nameLine >= 0) lines[nameLine] = `name: ${skillName}`;
        else lines.unshift(`name: ${skillName}`);
        const normalized = `---\n${lines.join("\n")}\n---\n`;
        return `${normalized}\n${SKILL_ADAPTER_NOTE}\n\n${text.slice(frontmatter[0].length)}`;
      }
      return `${SKILL_ADAPTER_NOTE}\n\n${text}`;
    },
  });
}

function asEnvName(value) {
  const match = value.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/);
  return match?.[1];
}

function asBearerEnvName(value) {
  const match = value.match(/^Bearer\s+\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/i);
  return match?.[1];
}

function convertMcpServer(server, report, pluginName, serverName) {
  const converted = structuredClone(server);
  const details = {
    plugin: pluginName,
    server: serverName,
    removedCursorAuth: false,
    removedPlacement: false,
    envCredentials: [],
    unsupportedEnvHeaders: [],
  };

  if (converted.auth) {
    details.removedCursorAuth = true;
    report.cursorOAuthFields.push({
      plugin: pluginName,
      server: serverName,
      fields: Object.keys(converted.auth).sort(),
    });
    delete converted.auth;
  }

  if (converted.placement !== undefined) {
    details.removedPlacement = true;
    delete converted.placement;
    report.droppedCursorPlacement.push(pluginName);
  }

  if (converted.type === "streamable-http" || (!converted.type && converted.url)) {
    converted.type = "http";
  }

  if (typeof converted.url === "string" && converted.url.includes("${")) {
    report.unresolvedEndpoints.push({
      plugin: pluginName,
      server: serverName,
      url: converted.url.replace(/\$\{([^}]+)\}/g, "<$1>"),
    });
    if (converted.type === "http") converted.enabled = false;
  }

  if (converted.headers) {
    const literalHeaders = {};
    const envHeaders = { ...(converted.env_http_headers ?? {}) };

    for (const [headerName, value] of Object.entries(converted.headers)) {
      const bearerEnv = asBearerEnvName(value);
      const envName = typeof value === "string" ? asEnvName(value) : undefined;
      if (bearerEnv && headerName.toLowerCase() === "authorization") {
        converted.bearer_token_env_var = bearerEnv;
        details.envCredentials.push(bearerEnv);
        report.requiredEnvVariables.push(bearerEnv);
        report.envHeaderConfigurations.push({
          plugin: pluginName,
          server: serverName,
          header: headerName,
          variable: bearerEnv,
        });
      } else if (envName) {
        envHeaders[headerName] = envName;
        details.envCredentials.push(envName);
        report.requiredEnvVariables.push(envName);
        report.envHeaderConfigurations.push({
          plugin: pluginName,
          server: serverName,
          header: headerName,
          variable: envName,
        });
      } else if (typeof value === "string" && value.includes("${")) {
        details.unsupportedEnvHeaders.push(headerName);
        report.unsupportedEnvHeaders.push({
          plugin: pluginName,
          server: serverName,
          header: headerName,
        });
      } else {
        literalHeaders[headerName] = value;
      }
    }

    if (Object.keys(literalHeaders).length > 0) converted.headers = literalHeaders;
    else delete converted.headers;
    if (Object.keys(envHeaders).length > 0) converted.env_http_headers = envHeaders;
  }

  return { converted, details };
}

export function convertMcpConfig(source, pluginName) {
  if (
    !source ||
    typeof source !== "object" ||
    !source.mcpServers ||
    typeof source.mcpServers !== "object"
  ) {
    throw new TypeError(`MCP config for ${pluginName} must contain an mcpServers object`);
  }

  const report = {
    cursorOAuthFields: [],
    droppedCursorPlacement: [],
    unsupportedEnvHeaders: [],
    unresolvedEndpoints: [],
    requiredEnvVariables: [],
    envHeaderConfigurations: [],
  };
  const codexServers = {};

  for (const [serverName, server] of Object.entries(source.mcpServers)) {
    const { converted } = convertMcpServer(
      server,
      report,
      pluginName,
      serverName,
    );
    codexServers[serverName] = converted;
  }

  return {
    codex: { mcpServers: codexServers },
    report,
  };
}

function manifestFor(entry, sourcePlugin, displayName, hasSkills, hasMcp) {
  const description = entry.description ?? sourcePlugin?.description ?? displayName;
  const manifest = {
    name: entry.name,
    version: sourcePlugin?.version ?? CODEX_PLUGIN_VERSION,
    description,
    interface: {
      displayName,
      shortDescription: description.slice(0, 120),
      category: sourcePlugin?.category ?? "Integrations",
    },
  };

  for (const field of [
    "author",
    "homepage",
    "repository",
    "license",
    "keywords",
  ]) {
    if (sourcePlugin?.[field] !== undefined) manifest[field] = sourcePlugin[field];
  }

  if (hasSkills) manifest.skills = "./skills/";
  if (hasMcp) manifest.mcpServers = "./.mcp.json";
  return manifest;
}

function pluginReadme(entry, displayName, firstParty) {
  if (!firstParty) return undefined;
  return `# ${displayName} for Codex

此插件包将源插件的 Skills 整理为 Codex marketplace 可安装的内容。

查看 [CODEX_ADAPTER.md](./CODEX_ADAPTER.md)，按其中的工具与路径映射使用插件工作流。

源插件：\`${entry.source}\`
`;
}

function addPackage(files, root, entry, sourcePath, firstParty, report) {
  const outputPath = `plugins/${entry.name}`;
  if (entry.name === "pstack" && firstParty) {
    for (const [path, file] of buildPstackCodex(root)) files.set(`${outputPath}/${path}`, file);
    report.firstPartyPackages.push(entry.name);
    return {
      name: entry.name,
      source: { source: "local", path: `./${outputPath}` },
      policy: { installation: "AVAILABLE", authentication: "ON_USE" },
      category: "Developer Tools",
    };
  }
  const cursorManifestPath = join(sourcePath, ".cursor-plugin", "plugin.json");
  const sourcePlugin = existsSync(cursorManifestPath)
    ? readJson(cursorManifestPath)
    : undefined;
  const displayName = sourcePlugin?.displayName ??
    titleFromReadme(join(sourcePath, "README.md"), entry.name);
  const skillsPath = join(sourcePath, "skills");
  const hasSkills = existsSync(skillsPath);
  const mcpPath = join(sourcePath, "mcp.json");
  const hasMcp = existsSync(mcpPath);
  const manifest = manifestFor(entry, sourcePlugin, displayName, hasSkills, hasMcp);

  addText(
    files,
    `${outputPath}/.codex-plugin/plugin.json`,
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  addText(
    files,
    `${outputPath}/CODEX_ADAPTER.md`,
    readFileSync(
      join(root, "codex", "docs", "codex-host-adapter.md"),
      "utf8",
    ),
  );

  if (firstParty) {
    addText(files, `${outputPath}/README.md`, pluginReadme(entry, displayName, true));
    for (const directory of ["agents", "docs"]) {
      addSourceTree(files, join(sourcePath, directory), `${outputPath}/${directory}`);
    }
    const licensePath = join(sourcePath, "LICENSE");
    if (existsSync(licensePath)) {
      files.set(`${outputPath}/LICENSE`, {
        bytes: readFileSync(licensePath),
        mode: 0o644,
      });
    }
  } else {
    for (const name of ["LICENSE"]) {
      const from = join(sourcePath, name);
      if (!existsSync(from)) continue;
      files.set(`${outputPath}/${name}`, {
        bytes: readFileSync(from),
        mode: statSync(from).mode & 0o111 ? 0o755 : 0o644,
      });
    }
  }

  if (hasSkills) addSkills(files, skillsPath, `${outputPath}/skills`);

  if (existsSync(mcpPath)) {
    const conversion = convertMcpConfig(readJson(mcpPath), entry.name);
    addText(
      files,
      `${outputPath}/.mcp.json`,
      `${JSON.stringify(conversion.codex, null, 2)}\n`,
    );
    report.cursorOAuthFields.push(...conversion.report.cursorOAuthFields);
    report.droppedCursorPlacement.push(...conversion.report.droppedCursorPlacement);
    report.unsupportedEnvHeaders.push(...conversion.report.unsupportedEnvHeaders);
    report.unresolvedEndpoints.push(...conversion.report.unresolvedEndpoints);
    report.requiredEnvVariables.push(...conversion.report.requiredEnvVariables);
    report.envHeaderConfigurations.push(...conversion.report.envHeaderConfigurations);
    report.mcpPackages.push(entry.name);
  }

  if (firstParty) {
    const omitted = ["agents", "hooks", "rules", "commands"]
      .filter((field) => sourcePlugin?.[field] !== undefined);
    if (omitted.length > 0) {
      report.nativeComponentsOmitted.push({
        plugin: entry.name,
        components: omitted,
      });
    }
    report.firstPartyPackages.push(entry.name);
  } else {
    report.thirdPartyPackages.push(entry.name);
  }

  return {
    name: entry.name,
    source: {
      source: "local",
      path: `./${outputPath}`,
    },
    policy: {
      installation: "AVAILABLE",
      authentication: "ON_USE",
    },
    category: sourcePlugin?.category ?? "Integrations",
  };
}

function applyOverrides(files, root) {
  const overridesRoot = join(root, "codex", "overrides", "plugins");
  if (!existsSync(overridesRoot)) return;
  for (const path of walkFiles(overridesRoot)) {
    const outputPath = join("plugins", relative(overridesRoot, path));
    files.set(outputPath, {
      bytes: readFileSync(path),
      mode: statSync(path).mode & 0o111 ? 0o755 : 0o644,
    });
  }
}

function renderReport(report) {
  const unique = (items) => [...new Set(items)].sort();
  report.cursorOAuthFields = report.cursorOAuthFields
    .filter((item, index, items) =>
      items.findIndex(
        (candidate) =>
          candidate.plugin === item.plugin && candidate.server === item.server,
      ) === index,
    )
    .sort((a, b) => a.plugin.localeCompare(b.plugin));
  report.droppedCursorPlacement = unique(report.droppedCursorPlacement);
  report.requiredEnvVariables = unique(report.requiredEnvVariables);
  report.envHeaderConfigurations.sort((a, b) =>
    `${a.plugin}:${a.header}`.localeCompare(`${b.plugin}:${b.header}`),
  );
  report.unsupportedEnvHeaders.sort((a, b) =>
    `${a.plugin}:${a.header}`.localeCompare(`${b.plugin}:${b.header}`),
  );
  report.unresolvedEndpoints.sort((a, b) =>
    `${a.plugin}:${a.server}`.localeCompare(`${b.plugin}:${b.server}`),
  );
  report.firstPartyPackages.sort();
  report.thirdPartyPackages.sort();
  report.mcpPackages.sort();
  report.skipped.sort((a, b) => a.name.localeCompare(b.name));
  report.nativeComponentsOmitted.sort((a, b) =>
    a.plugin.localeCompare(b.plugin),
  );
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function buildCodexEdition(root) {
  const sourceMarketplace = readJson(join(root, ".cursor-plugin", "marketplace.json"));
  const entries = sourceMarketplace.plugins ?? [];
  const files = new Map();
  const report = {
    sourceMarketplace: sourceMarketplace.name,
    codexMarketplace: CODEX_MARKETPLACE_NAME,
    cursorPluginCount: entries.length,
    firstPartyPackages: [],
    thirdPartyPackages: [],
    mcpPackages: [],
    cursorOAuthFields: [],
    droppedCursorPlacement: [],
    unsupportedEnvHeaders: [],
    unresolvedEndpoints: [],
    requiredEnvVariables: [],
    envHeaderConfigurations: [],
    nativeComponentsOmitted: [],
    skipped: [],
  };
  const plugins = [];

  for (const entry of entries) {
    const sourcePath = resolve(root, entry.source);
    if (!existsSync(sourcePath)) {
      report.skipped.push({
        name: entry.name,
        source: entry.source,
        reason: "Source directory is missing",
      });
      continue;
    }

    const firstParty = !entry.source.startsWith("third_party/");
    const hasSkills = existsSync(join(sourcePath, "skills"));
    const hasMcp = existsSync(join(sourcePath, "mcp.json"));
    if (!firstParty && !hasSkills && !hasMcp) {
      report.skipped.push({
        name: entry.name,
        source: entry.source,
        reason: "No skills or MCP configuration to package",
      });
      continue;
    }

    plugins.push(addPackage(files, root, entry, sourcePath, firstParty, report));
  }

  applyOverrides(files, root);
  const marketplace = {
    name: CODEX_MARKETPLACE_NAME,
    interface: {
      displayName: "Cursor Plugins for Codex",
    },
    plugins,
  };
  const rootMarketplace = {
    ...marketplace,
    plugins: plugins.map((plugin) => ({
      ...plugin,
      source: {
        ...plugin.source,
        path: `./codex/${plugin.source.path.slice(2)}`,
      },
    })),
  };
  report.codexPluginCount = plugins.length;
  report.thirdPartyCount = report.thirdPartyPackages.length;
  report.firstPartyCount = report.firstPartyPackages.length;
  report.mcpPackageCount = report.mcpPackages.length;
  report.cursorOAuthServerCount = report.cursorOAuthFields.length;
  report.droppedCursorPlacementCount = report.droppedCursorPlacement.length;
  report.requiredEnvVariableCount = report.requiredEnvVariables.length;
  report.envHeaderConfigurationCount = report.envHeaderConfigurations.length;
  report.unsupportedEnvHeaderCount = report.unsupportedEnvHeaders.length;
  report.unresolvedEndpointCount = report.unresolvedEndpoints.length;
  report.skippedCount = report.skipped.length;

  addText(
    files,
    ".agents/plugins/marketplace.json",
    `${JSON.stringify(marketplace, null, 2)}\n`,
  );
  addText(files, "docs/portability-report.json", renderReport(report));
  return { files, marketplace, rootMarketplace, report };
}
