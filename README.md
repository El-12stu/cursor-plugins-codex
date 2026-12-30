# Cursor Plugins for Codex

这份仓库从 Cursor 插件目录出发，整理出一套可供 Codex CLI 使用的本地 marketplace。里面既有生成后的插件包，也有生成器、移植记录和给后来者看的安装教程。

它适合想把现成的 Cursor 插件工作流带到 Codex、又不想把两边宿主能力混为一谈的人。项目不是 Cursor 或 OpenAI 官方发布的产品；插件的来源与许可仍以各自目录里的说明为准。

![Codex marketplace 产品示意图](docs/assets/marketplace-product.svg)

## 这份仓库做了什么

仓库保留了 Cursor 插件目录，并用生成器产出 Codex marketplace。生成器处理插件清单、Skills、agents 和 MCP 配置；它也会把需要人工处理的宿主差异写进适配说明和报告。

当前这份快照的 Cursor marketplace 有 618 个条目。生成器为其中 608 个生成了 Codex 包：17 个第一方插件和 591 个第三方插件。另有 10 个条目没有可打包的 Skill 或 MCP 配置，所以被跳过。这里的“生成”只表示包结构已产出，不表示每个插件都已安装、完成认证或通过 Codex 实际任务验证。

![仓库与 Codex 的生成、安装关系图](docs/assets/architecture.svg)

| 目录 | 内容 |
| --- | --- |
| `codex/` | 生成后的 marketplace、插件包、适配说明和 Codex 使用教程 |
| `pstack/` | pstack 源插件；Codex 专用改写集中在 `codex/overrides/plugins/pstack/` |
| `scripts/generate-codex-marketplace.mjs` | 从源 marketplace 重新生成 Codex 包 |
| `scripts/codex-marketplace.mjs` | 清单、Skill 和 MCP 配置的转换逻辑 |
| `codex/docs/portability-report.json` | 生成数量、认证字段、未解析 endpoint 等检查结果 |
| `harness/pstack/` | 从 pstack 源码生成的 Claude Code 适配树 |
| `CURSOR_PLUGIN_INDEX.md` | 原有的 Cursor 插件索引 |

## 安装

需要已安装支持插件 marketplace 的 Codex CLI。在终端执行：

```bash
codex plugin marketplace add El-12stu/cursor-plugins-codex --sparse codex
codex plugin add pstack@cursor-plugins-codex
codex plugin list --marketplace cursor-plugins-codex
```

加 marketplace 只会登记目录，不会把里面的所有插件都启用。建议先装 pstack；第三方服务插件需要各自的账号、权限和认证配置，使用前应先读对应包的 `CODEX_ADAPTER.md`。

修改源码后，从本地生成目录添加 marketplace：

```bash
git clone https://github.com/El-12stu/cursor-plugins-codex.git
cd cursor-plugins-codex
npm ci
npm run generate:codex
codex plugin marketplace add ./codex
codex plugin add pstack@cursor-plugins-codex
```

本机检查时，Codex CLI 0.180.0 已识别 `cursor-plugins-codex` 本地 marketplace，`pstack` 显示为已安装并启用。这个结果只覆盖本机目录安装和 pstack，不代表其余 connector 已连接。

## 开发环境

项目脚本需要 Node.js 22 或更新版本，以及 npm。macOS 上可以用 Homebrew 安装 Node.js 24：

```bash
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
npm ci
npm run check
```

`npm run check` 会检查生成结果、运行测试、验证插件清单，并核对 pstack 的 Claude Code 适配树。改动 Cursor 插件或 Codex override 后，用 `npm run generate:codex` 更新 marketplace。

## 生成与检查

修改 Cursor 源插件、MCP 配置或 Codex override 后，重新生成并检查工作区：

```bash
npm run generate:codex
npm run check
```

`codex/plugins/` 是生成结果，不是第二份权威源码。需要 Codex 专用内容时，先放入 `codex/overrides/plugins/`，再运行生成器。这样源插件更新后，Codex 包仍能从同一套步骤重新产出。

## 移植时要留心的地方

Skill 里的方法和说明通常能复用，工具调用和产品能力却不一定能照搬。Cursor 的 hooks、Canvas、Cloud Agent、模型角色配置和 OAuth 设置，都需要逐项对照 Codex 的实际接口。没有对应能力时，适配说明会标明缺口，不把目录里有文件写成运行时已经支持。

MCP 配置也不是连接成功的证明。生成器会转换 Codex 能识别的字段；Cursor 专用 OAuth 客户端信息不会原样带过去，含环境变量的 endpoint 会在报告中列出并停用。真正使用服务前，仍需在 Codex 里完成认证并核对工具列表。

## 文档

- [Codex 移植与使用教程](codex/docs/Codex移植与使用教程.md)
- [项目架构分析](codex/docs/项目架构分析.md)
- [Codex Host Adapter](codex/docs/codex-host-adapter.md)
- [pstack Codex Adapter](codex/docs/pstack-codex-adapter.md)
- [生成后的移植检查报告](codex/docs/portability-report.json)
- [Cursor 插件原始索引](CURSOR_PLUGIN_INDEX.md)

## 许可

本仓库包含多个来源的插件。使用或再发布某个插件前，请查看它所在目录的 `LICENSE` 和来源说明；不同目录的许可不一定相同。根目录生成器和文档没有通过一个总许可证覆盖所有第三方内容。
