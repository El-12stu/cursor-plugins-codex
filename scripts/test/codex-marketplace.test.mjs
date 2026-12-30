import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  buildCodexEdition,
  convertMcpConfig,
} from "../codex-marketplace.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

test("HTTP MCP configuration is converted to Codex native format", () => {
  const result = convertMcpConfig(
    {
      mcpServers: {
        demo: {
          type: "http",
          url: "https://example.test/mcp",
          placement: "server",
          auth: {
            CLIENT_ID: "${DEMO_CLIENT_ID}",
            CLIENT_SECRET: "${DEMO_CLIENT_SECRET}",
          },
          headers: {
            Authorization: "Bearer ${DEMO_TOKEN}",
            "X-Api-Key": "${DEMO_API_KEY}",
            "X-Region": "us",
          },
        },
        streamable: {
          type: "streamable-http",
          url: "https://example.test/streamable",
        },
      },
    },
    "demo",
  );

  const server = result.codex.mcpServers.demo;
  assert.equal(server.type, "http");
  assert.equal(server.oauth_resource, undefined);
  assert.equal(server.scopes, undefined);
  assert.equal(server.placement, undefined);
  assert.equal(server.auth, undefined);
  assert.equal(server.bearer_token_env_var, "DEMO_TOKEN");
  assert.deepEqual(server.env_http_headers, { "X-Api-Key": "DEMO_API_KEY" });
  assert.deepEqual(server.headers, { "X-Region": "us" });
  assert.equal(result.codex.mcpServers.streamable.type, "http");
  assert.deepEqual(result.report.cursorOAuthFields, [
    {
      plugin: "demo",
      server: "demo",
      fields: ["CLIENT_ID", "CLIENT_SECRET"],
    },
  ]);
});

test("stdio MCP entries keep their command and arguments", () => {
  const result = convertMcpConfig(
    {
      mcpServers: {
        local: {
          command: "npx",
          args: ["-y", "@example/mcp"],
        },
      },
    },
    "local",
  );

  assert.deepEqual(result.codex.mcpServers.local, {
    command: "npx",
    args: ["-y", "@example/mcp"],
  });
});

test("the generated marketplace accounts for every source entry", () => {
  const result = buildCodexEdition(ROOT);
  const report = result.report;
  const pstackManifest = JSON.parse(
    result.files
      .get("plugins/pstack/.codex-plugin/plugin.json")
      .bytes.toString("utf8"),
  );
  const pstackSkill = result.files
    .get("plugins/pstack/skills/poteto-mode/SKILL.md")
    .bytes.toString("utf8");
  const pstackSetup = result.files
    .get("plugins/pstack/skills/setup-pstack/SKILL.md")
    .bytes.toString("utf8");

  assert.equal(report.cursorPluginCount, 618);
  assert.equal(report.codexPluginCount, 608);
  assert.equal(report.firstPartyCount, 17);
  assert.equal(report.thirdPartyCount, 591);
  assert.equal(report.mcpPackageCount, 590);
  assert.equal(report.requiredEnvVariables.length, 9);
  assert.equal(report.envHeaderConfigurationCount, 9);
  assert.equal(report.skippedCount, 10);
  assert.equal(pstackManifest.name, "pstack");
  assert.equal(pstackManifest.$schema, undefined);
  assert.match(pstackSkill, /CODEX_ADAPTER\.md/);
  assert.match(pstackSetup, /default model and reasoning effort/);
  assert.equal(
    result.marketplace.plugins.length,
    report.firstPartyCount + report.thirdPartyCount,
  );
  assert.equal(result.rootMarketplace.plugins.length, result.marketplace.plugins.length);
  assert.equal(
    result.rootMarketplace.plugins.find((plugin) => plugin.name === "pstack").source.path,
    "./codex/plugins/pstack",
  );
});

test("Codex adapter files are present in packages with skills", () => {
  const result = buildCodexEdition(ROOT);
  const marketplace = result.marketplace.plugins;
  const packageWithSkill = marketplace.find(
    (plugin) => plugin.name === "google-docs",
  );
  const packagePath = packageWithSkill.source.path.slice(2);
  const manifest = JSON.parse(
    result.files
      .get(`${packagePath}/.codex-plugin/plugin.json`)
      .bytes.toString("utf8"),
  );
  const skillPath = `${packagePath}/skills/google-docs/SKILL.md`;

  assert.equal(manifest.name, "google-docs");
  assert.ok(result.files.has(`${packagePath}/CODEX_ADAPTER.md`));
  assert.ok(result.files.has(skillPath));
  const skill = result.files.get(skillPath).bytes.toString("utf8");
  assert.match(skill, /CODEX_ADAPTER\.md/);
  assert.match(skill, /name: google-docs/);
});

test("no API key values are copied into generated MCP configuration", () => {
  const result = buildCodexEdition(ROOT);
  const mcp = result.files.get("plugins/github/.mcp.json").bytes.toString("utf8");
  const server = JSON.parse(mcp).mcpServers.github;

  assert.equal(server.bearer_token_env_var, "GITHUB_PERSONAL_ACCESS_TOKEN");
  assert.doesNotMatch(mcp, /Bearer \$\{/);
  assert.doesNotMatch(mcp, /Authorization":\s*"Bearer/);
  assert.equal(result.files.has("plugins/github/mcp.json"), false);
});

test("URLs with unresolved environment references are disabled", () => {
  const result = convertMcpConfig(
    {
      mcpServers: {
        tenant: {
          type: "http",
          url: "https://${TENANT_HOST}/mcp",
        },
      },
    },
    "tenant",
  );

  assert.equal(result.codex.mcpServers.tenant.enabled, false);
  assert.equal(result.report.unresolvedEndpoints.length, 1);
});
