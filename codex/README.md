# Cursor Plugins 的 Codex 版

这是从当前 Cursor Plugins 仓库生成的 Codex 本地 marketplace。每个包采用 Codex 原生兼容布局，将可迁移的 Agent Skills 与 MCP 配置放进 Codex 插件目录，并附上宿主差异说明。它不是可直接发布到 ChatGPT 与 Codex 通用目录的 portable Agent Plugin。

先读：

1. [项目架构分析](./docs/项目架构分析.md)
2. [Codex 移植与使用教程](./docs/Codex移植与使用教程.md)
3. [生成后的移植检查报告](./docs/portability-report.json)

## 本机使用

在仓库根目录执行：

```bash
node scripts/generate-codex-marketplace.mjs
codex plugin marketplace add ./codex
codex plugin list --marketplace cursor-plugins-codex
codex plugin add pstack@cursor-plugins-codex
```

这是本地目录 marketplace，Codex 直接从 `./codex` 读取目录。重新生成后，已安装插件仍是 cache 副本；更新 pstack 时先移除再从本地 marketplace 安装：

```bash
codex plugin remove pstack@cursor-plugins-codex
codex plugin add pstack@cursor-plugins-codex
```

`codex plugin marketplace upgrade` 用于刷新 Git marketplace 快照，不用于这个本地 marketplace。其他插件按需安装，不会因为注册目录而全部启用。

生成 608 个插件包。10 个来源目录没有可打包的 skill 或 MCP 配置，因此会留在报告的 `skipped` 项中。MCP 服务的连接状态、账号授权和 Cursor OAuth 客户端不由生成器保证。

## 再生成与检查

`codex/plugins/` 是生成目录。pstack 的 Codex 专属改写放在 `codex/overrides/plugins/pstack/`，不要直接编辑生成副本。

```bash
node scripts/generate-codex-marketplace.mjs --check
node --test scripts/test/*.test.mjs
```
