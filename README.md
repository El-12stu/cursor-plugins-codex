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
| pstack for Codex（本次移植的 `0.15.51`） | 62 个 Skill、22 份 playbook、24 条工程原则 |

生成器保留可复用的 Skills、MCP 端点、环境变量声明和许可证，再按 Codex 的 manifest 与插件目录生成独立安装包。

## 架构

### pstack 的系统上下文

![pstack for Codex 的上游、打包与本机安装架构](docs/architecture/pstack-context.png)

[查看 Mermaid 源文件](docs/architecture/pstack-context.mmd)

| 仓库 | 在这套系统里的职责 |
| --- | --- |
| [`cursor/plugins`](https://github.com/cursor/plugins/tree/main/pstack) | 官方源码。跟踪器只读取 `main` 下的 `pstack/`，用 Git tree 标识判断内容是否变了。 |
| [`ScriptedAlchemy/pstack-codex`](https://github.com/ScriptedAlchemy/pstack-codex) | Codex 移植的设计参考。保留它的原生插件、显式调用、角色配置、PR 监看和辅助自动化。它不参与上游版本检测。 |
| `El-12stu/cursor-plugins-codex` | 存放官方源码快照、Codex 补丁和生成的安装包。用户通过这个仓库安装和接收更新。 |

### Marketplace 的打包结构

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

这版从 [ScriptedAlchemy 的 Codex 移植](https://github.com/ScriptedAlchemy/pstack-codex) 出发，把它锁定的上游 `0.15.36` 升到 [`0.15.51`](codex/pstack/upstream.json)。保留从项目历史学习维护习惯的 `automate-maintainer` 和 `automate-team`，也带上新版的 `no-prose`、worker 交接说明、精简后的 `reflect`，以及支持 TLC 和 Lean 4 的 `statechart`。旧版 Orchestrate playbook 已随上游退役：多 PR 先用 Multi-phase plan 列清依赖，执行时再按顺序或并行推进。

| 环节 | 沿用参考版的做法 | 这版做的工作 |
| --- | --- | --- |
| 入口 | 注册 Codex 原生 marketplace，再安装插件；用户显式调用 Skill | 支持本地检出和 GitHub 两种安装；文档和默认提示统一使用 Codex 实际注册的 `$pstack:技能名` |
| 执行 | `poteto-mode` 按任务选 playbook；角色、实现和独立验收各有说明 | 用新版 playbook 和 `worker.md` 交接，在 Codex 里传递任务目标、可改范围、验收条件和结果 |
| 交付 | 用 `gh` 跟踪 PR，按仓库状态审计 worktree | 保留独立的 PR 监看与验证；工作树审计读取 Codex 会话记录，区分仍在用的工作树和可清理项 |
| 更新 | 参考版记录上游提交，可检查差异 | 只跟踪官方 `cursor/plugins` 的 `pstack/`；自动合并、验证、发布，并把已经发布的包装到本机 |

![在 Codex 中调用 pstack 的任务路由、分工和验收流程](docs/architecture/pstack-runtime.png)

[查看 Mermaid 源文件](docs/architecture/pstack-runtime.mmd)

Skill 是一项可以单独调用的能力，例如解释代码；playbook 是一类任务的步骤，例如修 Bug；工程原则约束每一步怎么做，例如改完要重跑导致问题的原始操作。`poteto-mode` 接到任务后先挑 playbook，再读步骤需要的 Skill 和原则。

| 在 Codex 里做什么 | 入口和用法 |
| --- | --- |
| 修 bug、加功能、查回归 | `$pstack:poteto-mode` 选 playbook，列出步骤，再按需读取相应 Skill；其他任务照常使用 Codex |
| 拆分任务或做独立复核 | 子代理收到工作范围、验收条件和 `worker.md`；并行写代码时各用自己的 Git worktree |
| 调整不同角色的模型 | `$pstack:setup-pstack` 在 `~/.codex/pstack-models.md` 保存角色和推理预算；`inherit-parent` 继承当前会话 |
| 查看 PR 进展 | Babysit 通过 `gh` 看冲突、审查和 CI；Shipping 负责单独的落地验证 |
| 核对状态机或形式化证明 | `$pstack:statechart` 用 TLC 找 TLA+ 反例路径，或从 Lean 4 生成定理依赖和证明图 |
| 给团队接入定时分诊 | Benny 提供轮询模板和去重记录；按[集成教程](codex/plugins/pstack/automations/benny/README.md)为指定仓库启用 |

装好后新开一个 Codex 会话，试一条你能直接验收的任务：

```text
$pstack:poteto-mode 修复列表筛选后滚动位置跳回顶部的问题。
先复现，再做最小修复。改完重跑同一个操作，并检查清空筛选的行为。
```

不确定选哪个 Skill，可以先用 `$pstack:poteto-help`。只想查一个模块为什么这样设计，可以直接用 `$pstack:why`；只想理解代码怎么跑，用 `$pstack:how`。

### 官方更新怎么到本机

![从官方 pstack 更新、验证和发布到本机 Codex 的时序图](docs/architecture/pstack-update.png)

[查看 Mermaid 源文件](docs/architecture/pstack-update.mmd)

GitHub Actions 的 **Track pstack upstream** 按 5 分钟间隔调度，也可以在 Actions 页手动运行。官方仓库由 Cursor 管理，我们用轮询发现变化；GitHub 排队、完整测试和本机轮询都会影响实际到达时间。Mac 睡眠或未登录时暂停本机检查，恢复后继续。

| 阶段 | 实际动作 | 出现问题时 |
| --- | --- | --- |
| 发现更新 | 比较官方和本地记录的 `pstack/` Git tree。即使官方忘了改版本号，目录内容变了也能发现；其他插件变更不触发打包。 | 暂时连不上 GitHub 时保留当前包，下一轮再查。 |
| 生成候选 | 在临时目录把 Codex 补丁三方合并到新源码，重建 Codex 安装包与 Claude Code 镜像，检查 Cursor 专用指令是否混进 Codex 包。 | 补丁冲突或宿主检查失败时在 Actions 里显示文件和原因。 |
| 验证与发布 | 独立任务应用同一份候选补丁，跑包验证、上游测试和 Codex 工具测试。通过后只向 `main` 快进提交这批 pstack 文件。 | 测试失败或 `main` 已前进时保留旧包，避免覆盖其他提交。 |
| 本机跟进 | macOS 定时任务读取 `main` 的已发布版本。当前已启用的 pstack 有新版时，刷新这个 Git marketplace，再安装并核对版本。 | 已停用或卸载的 pstack 不会被重新打开；网络失败时下一轮重试。 |

安装包版本同时带上游版本、源码目录标识和生成物摘要。这样官方改了源码但没升版本，或者我们只修了 Codex 适配，Codex 都能区分新旧包。

```bash
node scripts/sync-pstack.mjs           # 只看上游有没有更新
node scripts/sync-pstack.mjs --apply &&  # 将可合并的改动带到本地
  node scripts/generate-pstack-harness-trees.mjs &&
  npm run generate:codex &&
  npm run check
```

维护时看三个位置：[上游版本记录](codex/pstack/upstream.json)、[Codex 补丁](codex/pstack/port.patch) 和[安装包的运行说明](codex/plugins/pstack/CODEX.md)。只改 Codex 行为时，按[补丁维护步骤](codex/docs/pstack-codex-adapter.md#维护-codex-补丁)修改。要回退已发布版本，先暂停 **Track pstack upstream**，再回退对应提交；问题修复后恢复跟踪。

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

### 从检出安装

和参考仓库一样，也可以 clone 后运行安装脚本。需要 Git、Node.js 22 或更高版本，以及支持 `codex plugin` 的 Codex。

```bash
git clone https://github.com/El-12stu/cursor-plugins-codex.git
cd cursor-plugins-codex
./scripts/install-pstack.sh
```

脚本先核对生成物，再把当前检出注册为本地 marketplace，最后安装 pstack。这个入口适合改补丁时在本机验证。

### 让本机跟随 GitHub 发布版本

在 macOS 上执行：

```bash
./scripts/install-pstack.sh --follow
```

这会注册 GitHub 版 marketplace、装入当前 pstack，并添加一个用户级定时任务，每 5 分钟检查一次，无须管理员权限。已有会话继续使用它开始时的工作上下文；新会话使用已更新的插件。查看状态、手动检查或停止跟踪：

```bash
launchctl print "gui/$(id -u)/io.github.el-12stu.pstack-codex-update"
PSTACK_UPDATE_VERBOSE=1 node scripts/update-pstack-install.mjs
./scripts/install-pstack.sh --stop-follow
```

停止跟踪会保留已安装的 pstack。日志在 `~/Library/Application Support/pstack-codex/`。其他系统可以用系统定时工具运行同一份更新脚本；也可以随时手动刷新：

```bash
codex plugin marketplace upgrade cursor-plugins-codex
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

`npm run check` 检查 marketplace、生成包、上游更新合并、Cursor/Claude 清单和 Claude Code 生成树，并对打包后的 `statechart` 重跑 TLA+ 和 Lean 测试，接着验证 PR 监看、Benny、worktree 和本机桥接。GitHub Actions 跑同一组检查。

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
| `pstack/` 等 17 个顶层插件目录 | 第一方 Cursor 插件源码 |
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
