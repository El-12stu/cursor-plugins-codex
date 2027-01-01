# Cursor Plugins for Codex

仓库收录 608 个可在 Codex 安装的插件。其中 [pstack for Codex](#pstack-for-codex) 走独立的移植流程：保留最新 pstack 的工程方法，把任务路由、子代理、PR 监看和验证换成 Codex 上可运行的做法。

![Cursor Plugins for Codex marketplace 界面示意](docs/assets/marketplace-product.png)

## 项目成果

| 项目 | 当前结果 |
| --- | ---: |
| Cursor marketplace 源条目 | 618 |
| Codex marketplace 插件包 | 608 |
| 第一方插件 | 17 |
| 第三方插件 | 591 |
| 可生成 MCP 配置的第三方插件 | 590 |
| pstack 上游版本 | [查看当前版本](codex/pstack/upstream.json) |
| pstack for Codex（0.15.51） | 62 个 Skill、22 份 playbook、24 条工程原则 |

生成器保留可复用的 Skills、MCP 端点、环境变量声明和许可证，再按 Codex 的 manifest 与插件目录生成独立安装包。

## 架构

![Cursor 插件到 Codex marketplace 的项目架构](docs/assets/architecture.png)

项目分成四层：

| 层 | 主要内容 | 作用 |
| --- | --- | --- |
| Cursor 源目录 | `.cursor-plugin/marketplace.json`、17 个第一方插件、`third_party/` | 保留 marketplace 的权威清单和每个插件的原始内容 |
| 生成器与适配 | `scripts/codex-marketplace.mjs`、`scripts/pstack-codex.mjs`、`codex/pstack/` | 转换插件配置；单独维护 pstack 的 Codex 差异 |
| Codex marketplace | `.agents/plugins/marketplace.json`、`codex/.agents/plugins/marketplace.json`、`codex/plugins/` | 根索引支持 GitHub sparse checkout；目录内索引支持本地开发安装 |
| 验证与报告 | npm scripts、GitHub Actions、`codex/docs/portability-report.json` | 检查插件清单、生成结果、宿主适配和真实测试行为 |

`codex/plugins/` 是生成物。pstack 的输入是上游源码和 `codex/pstack/port.patch`，其他插件继续走通用转换器。`--check` 会重新生成内容并与仓库中提交的安装包逐文件比较。

### 源项目分析

Cursor marketplace 有 618 条：17 个第一方工作流插件和 601 个第三方集成。第一方内容包含 107 个 Skill、14 个 agent 定义、3 份 rules 和 3 份 hooks 清单。第三方目录有 590 份 MCP 配置、11 个含 Skill 的目录；其中 10 个同时含 Skill 和 MCP，因此有 591 个第三方条目可以生成 Codex 包。剩余 10 个没有可打包的 Skill 或 MCP 配置，生成器会把它们列入报告。

Marketplace 是插件索引，manifest 描述包里的组件，Skill 提供工作方法，MCP 配置连接外部服务。维护者从 Cursor 源目录构建 Codex 安装包；使用者在 Codex 中登记 marketplace，再按任务安装需要的插件。

### 转换器做了什么

`scripts/codex-marketplace.mjs` 读取源 marketplace 与插件文件，按 Codex 包结构生成 manifest、Skill、MCP 配置和适配说明。MCP 转换逐项处理协议和连接字段：

| Cursor 源字段 | Codex 生成结果 |
| --- | --- |
| `streamable-http` 或省略 transport 的 HTTP URL | 统一写成 `type: "http"` |
| `Authorization: Bearer ${TOKEN}` | 写成 `bearer_token_env_var: "TOKEN"` |
| 其他 `${TOKEN}` header | 写入 `env_http_headers`，值仍是环境变量名 |
| Cursor OAuth `auth` 对象 | 将字段名和服务名写入移植报告，便于准备 Codex 侧服务配置 |
| URL 中的 `${TENANT_HOST}`、`${SERVICE_MCP_URL}` | 保留为账户参数，并在报告中列出对应插件 |
| Cursor 专属 `placement` | 从 Codex MCP 配置中移除 |
| stdio command 与 args | 保留为本地 MCP server 启动配置 |

生成的环境变量配置不包含用户 token。移植报告汇总服务地址参数、header 环境变量、源端 OAuth 字段和省略的组件，维护者可以据此完成各服务的 Codex 配置。

源目录、转换器、生成包和检查报告各自有清楚的职责。`codex/plugins/` 可以随时重建；Codex 专属内容放进 `codex/overrides/plugins/`，下一次生成会自动合并。

### 17 个第一方插件

| 插件 | 用途 |
| --- | --- |
| `teaching` | 学习路径、概念讲解和阶段复习 |
| `continual-learning` | 从 agent transcript 提炼可复用的项目约定 |
| `cursor-team-kit` | 日常研发流程、PR、UI 和 CLI 检查 |
| `thermos` | 多角度代码审查与问题归纳 |
| `create-plugin` | 插件结构、manifest 和质量检查 |
| `ralph-loop` | 以可观察结果推进多轮任务 |
| `agent-compatibility` | CLI、agent 能力和文档兼容性检查 |
| `cli-for-agent` | 设计适合 agent 使用的命令行工具 |
| `pr-review-canvas` | 将 PR 审查过程组织成可浏览的结果 |
| `docs-canvas` | 将架构材料整理成可视化文档 |
| `cursor-sdk` | Cursor SDK、Cloud Agent 和 webhook 参考 |
| `origin-apps` | Cursor Origin API 与 GitHub App 工作流 |
| `orchestrate` | 多个 Cursor Cloud Agent 的状态协调 |
| `pstack` | 以 playbook、原则和专门 Skill 组成的工程工作流 |
| `dyl-stack` | 在 pstack 上扩展团队规范与交付流程 |
| `grok-voice` | Grok realtime、语音输入和语音输出工程指南 |
| `advisor` | 在关键检查点调用外部建议并记录判断 |

## pstack for Codex

这版从 [ScriptedAlchemy 的 Codex 移植](https://github.com/ScriptedAlchemy/pstack-codex) 出发，把它锁定的上游 `0.15.36` 升到 [`0.15.51`](codex/pstack/upstream.json)。独立保留学习项目维护习惯的 `$automate-maintainer` 和 `$automate-team`，也带上最新版的 `$no-prose`、worker 交接说明、精简后的 `$reflect`，以及支持 TLC 和 Lean 4 的 `$statechart`。旧版 Orchestrate playbook 已随上游退役：多 PR 先用 Multi-phase plan 列清依赖，执行时再按顺序或并行推进。

| 在 Codex 里做什么 | 入口和用法 |
| --- | --- |
| 修 bug、加功能、查回归 | `$poteto-mode` 选 playbook，列出步骤，再按需读取相应 Skill；其他任务照常使用 Codex |
| 拆分任务或做独立复核 | 子代理收到工作范围、验收条件和 `worker.md`；并行写代码时各用自己的 Git worktree |
| 调整不同角色的模型 | `$setup-pstack` 在 `~/.codex/pstack-models.md` 保存角色和推理预算；`inherit-parent` 继承当前会话 |
| 查看 PR 进展 | Babysit 通过 `gh` 看冲突、审查和 CI；Shipping 负责单独的落地验证 |
| 核对状态机或形式化证明 | `$statechart` 用 TLC 找 TLA+ 反例路径，或从 Lean 4 生成定理依赖和证明图 |
| 给团队接入定时分诊 | Benny 提供轮询模板和去重记录；按[集成教程](codex/plugins/pstack/automations/benny/README.md)为指定仓库启用 |

装好后新开一个 Codex 会话，试一条你能直接验收的任务：

```text
$poteto-mode 修复列表筛选后滚动位置跳回顶部的问题。
先复现，再做最小修复。改完重跑同一个操作，并检查清空筛选的行为。
```

不确定选哪个 Skill，可以先用 `$poteto-help`。只想查一个模块为什么这样设计，可以直接用 `$why`；只想理解代码怎么跑，用 `$how`。

### pstack 怎么跟上游更新

```mermaid
flowchart LR
    A["检查 cursor/plugins 的 pstack 目录"] --> B{"源码有变化？"}
    B -->|有| C["把 Codex 补丁合到新源码"]
    C -->|合得上| D["重新打包并跑测试"]
    D -->|通过| E["更新原仓库的 main"]
    C -->|有冲突| F["Actions 记录冲突或失败原因"]
    D -->|失败| F
```

GitHub Actions 每天检查一次，也能在 Actions 页手动运行 **Track pstack upstream**。跟踪器比较 `pstack/` 的 Git 目录版本，其他插件更新时不会触发重打包。新版本通过测试才会发到 `main`；碰到冲突或测试失败，线上安装包继续停在最近一次成功的版本。

```bash
node scripts/sync-pstack.mjs           # 只看上游有没有更新
node scripts/sync-pstack.mjs --apply &&  # 将可合并的改动带到本地
  node scripts/generate-pstack-harness-trees.mjs &&
  npm run generate:codex &&
  npm run check
```

维护时看三个位置：[上游版本记录](codex/pstack/upstream.json)、[Codex 补丁](codex/pstack/port.patch) 和[安装包的运行说明](codex/plugins/pstack/CODEX.md)。只想改 Codex 侧行为时，按[补丁维护步骤](codex/docs/pstack-codex-adapter.md#维护-codex-补丁)修改；改完重新打包，安装包会得到新的版本标识。

## 安装到 Codex

在 Codex CLI 或桌面端使用同一账户时，执行：

```bash
codex plugin marketplace add El-12stu/cursor-plugins-codex \
  --sparse .agents/plugins \
  --sparse codex/plugins
codex plugin add pstack@cursor-plugins-codex
codex plugin list --marketplace cursor-plugins-codex
```

Marketplace 注册后可以安装 608 个条目中的任意插件。先从 pstack 开始，可以直接使用项目的任务路由和工程 playbook；第三方服务插件按自己的工作需要安装。

Git marketplace 更新：

```bash
codex plugin marketplace upgrade cursor-plugins-codex
```

更新某个已经安装的插件：

```bash
codex plugin remove pstack@cursor-plugins-codex
codex plugin add pstack@cursor-plugins-codex
```

GitHub 根索引把插件路径指向 `codex/plugins/`，两条 sparse path 分别拉取索引和生成包。本地开发可以从仓库根目录执行 `codex plugin marketplace add "$PWD/codex"`。

## 从 Cursor 移植插件

移植工作沿着“盘点源能力、映射宿主、生成包、用目标宿主验证”的顺序进行。

### 1. 盘点插件

从 `.cursor-plugin/marketplace.json` 找到插件目录和描述，再读 `.cursor-plugin/plugin.json`。列出它使用的 Skill、reference、script、agent、rule、hook、MCP server、运行时和外部账户。

把每一项归入三类：

| 组件 | 迁移方式 |
| --- | --- |
| Skills、说明和参考资料 | 保留内容，检查里面的工具名、路径和交互方式 |
| Manifest、MCP 配置 | 转成 Codex 的插件 manifest 与 `.mcp.json` |
| Hooks、Canvas、云端 agent、角色模型表 | 按 Codex 宿主能力设计对应实现，并记录行为映射 |

### 2. 生成 Codex 包

一个插件包的基本结构：

```text
my-plugin/
  .codex-plugin/
    plugin.json
  README.md
  CODEX_ADAPTER.md
  skills/
    my-skill/
      SKILL.md
      references/
      scripts/
  .mcp.json
  LICENSE
```

manifest 声明包名、版本、Skills 和 MCP 配置位置。Skill 保留明确的触发描述和工作步骤。`CODEX_ADAPTER.md` 记录原工作流中需要 Codex 工具或路径替换的部分。

### 3. 处理宿主能力

| Cursor 源能力 | Codex 对应方式 |
| --- | --- |
| Agent Skills | 保留 Skill 内容，由 Codex 加载 |
| `Task` 与自定义 subagent 类型 | 使用 Codex subagent；`agents/*.md` 作为委派任务的说明 |
| `Grep`、`Glob` | 终端环境使用 `rg` 或当前工作区的搜索能力 |
| `.mdc` rules | 将项目长期约定整理到 `AGENTS.md` |
| Cursor model slug | 使用当前 Codex 模型及 subagent 默认配置 |
| Hooks | 根据 Codex 事件机制建立新的 hook 配置 |
| Canvas、Bugbot、Cloud Agent | 对应到 Codex 当前提供的能力和界面 |
| MCP | 转换为 Codex 原生 `.mcp.json`，保留实际 transport 与环境变量名 |

这样可以让技能继续发挥它的工程方法，同时把宿主相关的工具调用写成 Codex 能执行的方式。

### 4. 设置 MCP 连接

每个插件的 `.mcp.json` 保存 endpoint、transport 和认证所需的环境变量名。用户密钥由本机环境或 Codex 账号设置管理，不写入插件包。当前报告列出 9 组 header 环境变量、6 个租户域名或账户专属 endpoint，以及包含 Cursor OAuth client 字段的服务名和字段名。按插件目录内的 `CODEX_ADAPTER.md` 与服务方说明填入账户参数后，即可在 Codex 中建立连接。

### 5. 验证真实行为

对每个移植包，按以下顺序验证：

1. Codex 能在 marketplace 中发现插件。
2. 插件可安装，Skill 能被加载。
3. MCP server 连通，Codex 显示服务实际提供的工具。
4. 先用只读请求确认账号、workspace 和权限。
5. 使用服务提供的安全测试对象完成写入，再到目标服务中核对结果。

报告区分生成物、已安装的插件和实际连接。pstack 已在本机 Codex CLI 安装和启用；外部服务按各自账户完成连接后即可单独验证。

## 本地开发

### 安装环境

macOS 使用 Homebrew 安装 Node.js 24。项目脚本要求 Node.js 22 或更新版本：

```bash
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

pstack 的完整测试还需要 Bun、Java 21、TLA+ TLC 1.7.4 和 Lean 4.34.1。Bun 用于 PR 监看器测试和类型检查，Lean 用于重跑证明语料。macOS 可以用 `brew install bun` 安装 Bun。

```bash
brew install mise
brew install --cask temurin@21
mkdir -p "$HOME/.local/share/tlaplus"
mkdir -p "$HOME/.local/share/tlaplus/1.7.4"
curl -fL \
  https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar \
  -o "$HOME/.local/share/tlaplus/1.7.4/tla2tools.jar"
echo "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88  $HOME/.local/share/tlaplus/1.7.4/tla2tools.jar" \
  | shasum -a 256 -c -
export TLA2TOOLS="$HOME/.local/share/tlaplus/1.7.4/tla2tools.jar"
mise install 'http:lean[url=https://github.com/leanprover/lean4/releases/download/v4.34.1/lean-4.34.1-darwin_aarch64.zip,checksum=sha256:9019fcd34e93fddf0ecf9d40d28f05a86ba563ac3b701a9c5116ce1c96379360]@4.34.1'
export LEAN_SYSROOT="$(mise where 'http:lean[url=https://github.com/leanprover/lean4/releases/download/v4.34.1/lean-4.34.1-darwin_aarch64.zip,checksum=sha256:9019fcd34e93fddf0ecf9d40d28f05a86ba563ac3b701a9c5116ce1c96379360]@4.34.1')"
```

依赖安装和完整检查：

```bash
npm ci
npm run check
```

`npm run check` 检查 marketplace、生成包、上游更新合并、Cursor/Claude 清单和 Claude Code 生成树，并运行 pstack 的状态图、Lean、PR 监看、Benny、worktree 和本机桥接测试。GitHub Actions 跑同一组检查。

### 修改与重新生成

| 要修改的内容 | 维护位置 | 命令 |
| --- | --- | --- |
| Cursor 源插件 | 顶层插件目录或 `third_party/<name>/` | `npm run generate:codex` |
| pstack 的 Codex 差异 | `codex/pstack/port.patch` | `npm run generate:codex` |
| marketplace 转换逻辑 | `scripts/codex-marketplace.mjs` | `npm test` |
| pstack Claude Code 适配 | `pstack/` 与 `pstack/docs/harness/claude-code.md` | `node scripts/generate-pstack-harness-trees.mjs` |
| Codex 文档 | 本 README 与 `codex/docs/` | `npm run check` |

重新生成后运行 `npm run check`。生成器检查能确认源清单、插件 manifest、MCP 转换、adapter 和生成目录保持同步。

## 目录速查

| 路径 | 内容 |
| --- | --- |
| `.cursor-plugin/marketplace.json` | Cursor 源 marketplace |
| `pstack/`、17 个顶层插件目录 | 第一方 Cursor 插件源码 |
| `third_party/` | 第三方插件源码和许可证 |
| `codex/.agents/plugins/marketplace.json` | Codex marketplace 清单 |
| `.agents/plugins/marketplace.json` | GitHub 仓库根索引，插件路径指向 `codex/plugins/` |
| `codex/plugins/` | 生成后的 Codex 插件包 |
| `codex/overrides/plugins/` | Codex 专属改写 |
| `codex/docs/portability-report.json` | 插件生成、MCP 字段和 endpoint 报告 |
| `scripts/codex-marketplace.mjs` | 核心转换逻辑 |
| `scripts/generate-codex-marketplace.mjs` | Codex marketplace 生成与漂移检查 |
| `scripts/generate-pstack-harness-trees.mjs` | pstack Claude Code 适配树生成器 |
| `harness/pstack/claude-code/` | 生成后的 Claude Code 插件目录 |
| `CURSOR_PLUGIN_INDEX.md` | 按插件列出的源目录索引 |

架构与移植教程已整合在本 README。短版文档仍保留在 [`codex/docs/`](codex/docs/) 供只下载 `codex/` marketplace 的使用者查阅。

## 许可

每个插件目录保留对应来源许可证。再发布或修改插件时，以该目录中的 `LICENSE` 和来源说明为准；生成器、报告和项目文档由各自文件说明其来源。
