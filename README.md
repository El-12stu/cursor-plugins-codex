# PStack4Codex

把 Cursor 官方 PStack 的工程工作流带进 Codex，整理成一套可以直接安装和使用的原生插件。

PStack 本体是由 [Lauren Tan（@poteto）](https://x.com/poteto) 开发的一个 cursor plugins 工具。她把自己做工程时反复使用的方法整理成了 [PStack](https://github.com/cursor/plugins/tree/main/pstack)：先由 `poteto-mode` 判断任务，再挑合适的 Playbook，调用专门的 Skill，并用工程原则把实现和验证串起来。它想解决的不是让 AI 写更多代码，而是少走弯路、交付更容易检查的结果。

![Lauren Tan 对 PStack 的介绍，截图取自 Cursor 官方 PStack README](docs/architecture/pstack-origin.png)

<sub>截图来源：[Cursor 官方 PStack README](https://github.com/cursor/plugins/tree/main/pstack)</sub>

在 X(Twitter）上受这套方法和 ScriptedAIChemy 启发，我们把 PStack 接到了 Codex, 并支持上游更新经验证后自动同步。保留它的工作流程、Playbooks 和工程原则，再把 Cursor 专属的运行约定改成 Codex 的插件、Skill 和 subagent 用法。

![PStack4Codex 的上游、Codex 适配、自动验证与本机安装架构](docs/architecture/pstack-context.png)

## 当前版本

<!-- pstack-generated-stats:start -->
| 项目 | 当前状态 |
| --- | --- |
| Cursor 官方 PStack | `0.15.51` |
| Codex 插件 | `0.15.51+codex.defc4895e1ba.5aeb9753ff7e` |
| Skills | 上游 60 个，Codex 发行包 62 个 |
| Playbooks | 22 个 |
| 工程原则 | 24 个 |
<!-- pstack-generated-stats:end -->

上游版本记录和 Codex 移植补丁分别保存在 [`codex/pstack/upstream.json`](codex/pstack/upstream.json) 与 [`codex/pstack/port.patch`](codex/pstack/port.patch)。Codex 适配包额外加入两个维护与协作 Skill。插件版本由上游版本、PStack 源目录标识和生成摘要共同组成；源码变化或 Codex 适配变化都会得到新的版本号。

## PStack 怎么工作

![PStack 在 Codex 中的任务路由、执行分工和验收流程](docs/architecture/pstack-runtime.png)

接到多步骤工程任务时，先调用 `$pstack:poteto-mode`。它根据问题选择 playbook，再按步骤使用对应的 Skill 和工程原则。简单问题继续按 Codex 的常规方式处理。

| 组成 | 负责什么 | 例子 |
| --- | --- | --- |
| Skill | 一项可以调用的专门能力 | `$pstack:how` 解释代码如何运行；`$pstack:why` 查设计原因 |
| Playbook | 一类任务的执行顺序 | Bug 修复、功能开发、性能排查、PR 交付 |
| 工程原则 | 实施过程中持续使用的判断准则 | 修根因、按行为测试、证明结果有效 |
| `poteto-mode` | 根据任务选流程并安排工作 | 选 playbook、安排检查点、收集验证结果 |
| Codex adapter | 将 Cursor 工作流接到 Codex 工具 | subagent、worktree、模型配置、PR 检查 |

单个任务可以这样开始：

```text
$pstack:poteto-mode 修复列表筛选后滚动位置跳回顶部的问题。
先复现，再做最小修复。改完重跑同一个操作，并检查清空筛选的行为。
```

想先了解怎么选 Skill，可以调用 `$pstack:poteto-help`。想配置不同角色使用的模型和推理强度，可以调用 `$pstack:setup-pstack`。

### Codex 适配

这个移植保留 PStack 的 Skills、playbooks、工程原则、参考资料和脚本，并调整宿主相关部分：

- 用 Codex 支持的 `$pstack:技能名` 标识和插件 manifest 暴露 Skills。
- 用 Codex subagent 的任务描述、模型字段和推理预算承接并行协作。
- 通过 `~/.codex/pstack-models.md` 配置不同角色的模型和 reasoning effort。
- 用 Codex 的 Git worktree 与会话上下文管理并行工作和恢复任务。
- 保留状态机验证工具及其 TLA+、Lean 4 检查流程。
- 将上游更新保存为精确源码快照，再三方合并 `port.patch`，让 Codex 适配随 PStack 更新继续存在。

适配依据、文件边界和维护方法见 [`codex/docs/pstack-codex-adapter.md`](codex/docs/pstack-codex-adapter.md)。

## 上游更新如何进入项目

![从 Cursor 官方 PStack 到本机 Codex 的更新时序](docs/architecture/pstack-update.png)

GitHub Actions 每 5 分钟检查 Cursor 官方 `cursor/plugins` 仓库中的 `pstack/` 目录。检查以 Git tree 为准，因此即使上游没有调整版本号，只要 PStack 内容变化就会进入构建。

1. 读取新 PStack 源码，并把 Codex 补丁三方合并到新版本。
2. 重新生成 marketplace 安装包，检查上游文档和 Codex 运行要求。
3. 运行安装包测试、上游测试、状态机验证和文档检查。
4. 全部通过后，GitHub Actions 将已验证的 PStack 更新提交到 `main`。
5. 本机更新任务读取已发布的插件版本；新会话随后使用新版本。

补丁干净应用时自动发布；上游和 Codex 同时改动同一位置时，GitHub Actions 会保留现有版本，并在运行结果里指出冲突。维护者处理补丁后，下一轮即可继续跟踪。

## 安装

需要 Git、Node.js 22 或更新版本，以及支持 `codex plugin` 命令的 Codex。

```bash
codex plugin marketplace add El-12stu/pstack4codex \
  --sparse .agents/plugins \
  --sparse codex/plugins && \
codex plugin add pstack@pstack4codex
```

装好后开一个新的 Codex 任务，就可以调用 `$pstack:poteto-mode`。检查安装状态：

```bash
codex plugin list --marketplace pstack4codex
```

在本机检出中开发或验证时：

```bash
git clone https://github.com/El-12stu/pstack4codex.git
cd pstack4codex
./scripts/install-pstack.sh
```

### 本机自动跟随

macOS 上可以让 Codex 自动读取本仓库已发布的 PStack：

```bash
./scripts/install-pstack.sh --follow
```

它会注册 GitHub marketplace、安装 PStack，并建立用户级定时任务，每 5 分钟检查一次已发布版本。新会话会读取更新后的插件。查看运行状态或停止跟随：

```bash
launchctl print "gui/$(id -u)/io.github.el-12stu.pstack-codex-update"
PSTACK_UPDATE_VERBOSE=1 node scripts/update-pstack-install.mjs
./scripts/install-pstack.sh --stop-follow
```

## 仓库结构

```text
.
├── pstack/                         # Cursor 官方 PStack 源码快照
├── codex/
│   ├── pstack/
│   │   ├── upstream.json           # 上游仓库、commit、tree 和版本
│   │   └── port.patch              # Codex 专项适配
│   ├── plugins/pstack/             # 生成后的 Codex 插件
│   └── docs/pstack-codex-adapter.md
├── .agents/plugins/marketplace.json
├── .github/workflows/
│   ├── sync-pstack.yml             # 上游轮询、独立验证、通过后发布
│   └── validate-pstack.yml         # PR 与 main 检查
├── scripts/
│   ├── sync-pstack.mjs
│   ├── generate-pstack-codex.mjs
│   └── install-pstack.sh
└── docs/architecture/              # 架构图 Mermaid 源码与 PNG
```

`pstack/` 是上游源码快照，不在其中直接写 Codex 行为；Codex 差异进入 `port.patch`。生成器从两者构建 `codex/plugins/pstack/`，验证器检查版本、marketplace 入口与产物。更新工作流只提交这些 PStack 文件。

## 本地开发与验证

```bash
npm ci
npm run check
```

检查包括生成物一致性、插件清单、安装与同步逻辑测试、PStack Skills 脚本测试、状态机验证，以及上游文档链接和 Skill/playbook 目录的一致性。状态机测试使用仓库锁定的 Bun、Java、TLC 和 Lean 版本。

检查上游是否有变化、在本地应用兼容更新、重新生成和验证：

```bash
node scripts/sync-pstack.mjs
node scripts/sync-pstack.mjs --apply
npm run generate:pstack
npm run check
```

GitHub Actions 会从干净 checkout 独立验证候选更新，再发布经过测试的文件。图的 Mermaid 源码位于 [`docs/architecture`](docs/architecture/README.md)。
