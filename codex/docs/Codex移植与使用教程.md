# Codex 移植与使用教程

本教程先解释仓库结构，再给出本机 Codex 安装步骤和供其他维护者复用的移植方法。它以 `codex/` 当前生成器和包结构为准，避免把 Cursor 的运行时行为直接假设成 Codex 功能。

## 1. 在本机安装

在仓库根目录运行：

```bash
node scripts/generate-codex-marketplace.mjs
codex plugin marketplace add ./codex
codex plugin list --marketplace cursor-plugins-codex
codex plugin add pstack@cursor-plugins-codex
```

重启 Codex 或新建一条会话后，再让它做一项小型分析任务，并明确要求使用 pstack。检查它是否读取 `poteto-mode`、按目标选择 playbook、遵守 Codex adapter，以及把验证结果如实汇报。

此处只安装 pstack。Marketplace 中其他服务条目按需安装；它们不会因为添加 marketplace 就自动连接或获得授权。

更新源码后，本机已安装的插件仍是 Codex cache 副本。更新已安装的 pstack：

```bash
node scripts/generate-codex-marketplace.mjs
codex plugin remove pstack@cursor-plugins-codex
codex plugin add pstack@cursor-plugins-codex
```

`codex plugin marketplace upgrade` 用于 Git marketplace 快照，这里是本地 marketplace，所以直接从本地目录重新安装。

检查生成物和测试：

```bash
node scripts/generate-codex-marketplace.mjs --check
node --test scripts/test/*.test.mjs
```

## 2. Cursor 和 Codex 的扩展面

| 需求 | Cursor 源项目常见做法 | Codex edition 做法 |
| --- | --- | --- |
| 工作流知识 | 插件 manifest 引用 `skills/` | 保留 Agent Skills；只有跨越宿主边界的步骤才写 adapter。 |
| 插件索引 | `.cursor-plugin/marketplace.json` | `.agents/plugins/marketplace.json`，各 package 独立放在 `plugins/`。 |
| 本地 HTTP MCP | Cursor `mcp.json` 中的 `type: "http"` | 写入 Codex 原生 `.mcp.json`，保留 Codex `type: "http"` 格式。 |
| 本地 stdio MCP | `command` 和 `args` | 保留命令与参数；首次运行还要验证 Node/npm 等前置条件。 |
| API Key header | Cursor 变量占位符 | 映射成 Codex 的 `bearer_token_env_var` 或 `env_http_headers` 环境变量名，不写入实际 token。 |
| OAuth | Cursor connector 自己的 client 配置或 UI | 重新确认目标服务的 OAuth 注册/动态注册方式；Cursor client id/secret 不自动通用。 |
| 子代理 | Cursor `Task`、特定 `subagent_type` 与 per-call 模型 slug | 让 Codex 按目标使用 subagent；不向 Codex 传 Cursor 类型或字段。 |
| 模型配置 | pstack 自定义角色表 | Codex `[agents]` 可设默认子代理模型/effort；它不是同形角色表。 |
| 项目约定 | Cursor `.mdc` rules 等 | 仓库级行为放 `AGENTS.md`；一次任务要求放当前 prompt；全局 Codex 默认另行配置。 |
| Hooks | Cursor `hooks.json` 和 Cursor 生命周期事件 | 只有确认事件、输入协议和副作用匹配后才写 Codex hook；不转录原 JSON。 |
| Canvas、自动化与云端 agents | Cursor 的产品能力 | 单独评估当前 Codex surface；没有等价能力就跳过，不用 Markdown 伪装 UI 或自动化。 |

## 3. 迁移一个插件的流程

### 第一步：列出组件和依赖

从 Cursor manifest 读取清单和路径，盘点：

- Skills、参考文件、脚本和资源。
- MCP transport、endpoint、认证字段和所需环境变量。
- Agent 定义、规则、命令、hooks 和它们依赖的 Cursor 工具。
- 运行时需要的 npm/bun/python/浏览器、外部账号和服务权限。

先判断每一项是内容、配置，还是宿主运行时能力。内容可以搬，配置要转换，运行时能力要实现或明确标注不支持。

### 第二步：建立端到端能力表

对每项写一行：

| 源能力 | 使用方 | 目标宿主能力 | 转换方式 | 验证方法 |
| --- | --- | --- | --- | --- |
| `feature` playbook | 路由 skill | Codex skill + subagent | 保留步骤，改工具调用 | 用真实的小功能任务演练 |
| GitHub MCP | review skill | Codex HTTP MCP | 重新配 endpoint/auth | list tools 后读 PR/检查权限 |
| Cursor stop hook | agent lifecycle | Codex hook 或无等价能力 | 先确认事件语义 | 触发一个安全、可撤销的测试 |

没有目标能力或没有验证方式时，把它列为已知缺口。不要把“写完代码”当“能力已经成立”。

### 第三步：做最小 Codex package

推荐结构：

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
```

只保留真实存在的组件。Skill frontmatter 名称应短、唯一、可发现；技能描述写清何时使用。manifest 中 `skills` 指向 package 内 skill 目录。MCP server 则保持与真实 endpoint/transport 一致。

这份教程面向 Codex 原生兼容包。OpenAI 也定义了 portable Agent Plugins：它使用根目录 `plugin.json` 与 `mcp.json`，并要求各自符合 Agent Plugins schema。两套清单不是改名关系；特别是 MCP 认证字段和 transport 表达不同。本生成器保留 Codex 的环境变量认证字段，因此只声明 Codex CLI/桌面兼容，不声称可作为 ChatGPT 与 Codex 的通用 portable package。

### 第四步：适配 tool calls 和宿主依赖

通读 skill 中每一个工具名、命令、路径、模型、文件写入和交互点。执行时先验证目标 Codex surface 的真实工具 schema。将：

- 工具代号替换为 Codex 实际可用工具，不可用的步骤标出；
- Cursor model slug 替换为当前 Codex 模型继承或用户授权的设置；
- `.cursor/rules` 引用改成显式读取普通 Markdown 或项目 `AGENTS.md`；
- 与 Cursor 本地 `~/.cursor` 绑定的路径迁移到 Codex 约定位置；
- Cursor 专属事件 hooks 拆出单独设计，检查阻塞、失败和重复执行。

### 第五步：把认证单独处理

对每个 server 记录是公开端点、API key、OAuth、租户域名还是本地命令。认证配置只能引用环境变量名，不将真实值纳入插件包、报告、命令输出或截图。

移植 OAuth 时应确认 Codex 所需的 client registration、callback、scopes、refresh 行为和 server 的 DCR 支持。只有服务公开 endpoint 不等于认证已完成。

### 第六步：做真实宿主验证

最低验证集：

1. market manifest 能被 Codex CLI 发现。
2. plugin 能安装，技能可被显式选择或按描述加载。
3. MCP server 能启动/连接，工具清单符合 skill 使用的工具。
4. 用无副作用请求或只读路径确认连接授权。
5. 对写操作先做预览或草稿；按服务风险验证确认边界。
6. 检查生成 diff、认证数据和本地文件写入边界。
7. 用一个真实任务比较“期望能力”和“Codex 实际结果”。

每个状态标为 `生成`、`已安装`、`已连接`、`已验证` 或 `不支持`。不要用单一的“完成”覆盖不同证据。

### 第七步：建立不会漂移的发布结构

保持一份权威源码，将 Codex 变体存为：

- 显式手工 override；
- 从源数据生成的 package；
- 机器可读的差异和验证报告。

CI 至少需要检查生成物可复现、marketplace 清单和 plugin 包名一致、MCP 配置可解析、必需 adapter 存在、所有本地链接有效。人工确认项放在 report 中，不伪装成自动验证。

## 4. 本仓库的生成器如何用

`scripts/generate-codex-marketplace.mjs` 读取 `.cursor-plugin/marketplace.json`，遍历 marketplace 项目并生成：

- `codex/.agents/plugins/marketplace.json`；
- `codex/plugins/<name>/.codex-plugin/plugin.json`；
- 第一方 package 的 skills、agents 和 docs；
- 第三方 package 的 skills、MCP config 和 MIT `LICENSE`；
- Codex 原生格式的 `codex/plugins/<name>/.mcp.json`；
- 每个 package 的 `CODEX_ADAPTER.md`；
- `codex/docs/portability-report.json`。

Cursor rules 不会自动装成 Codex rules；本生成器将它们列在差异报告中，并不复制成隐式生效的策略。

MCP 处理由 `scripts/codex-marketplace.mjs` 承担。它会保留 Codex 原生 HTTP transport、把 `Bearer ${TOKEN}` 转成环境变量名字段，丢弃 Cursor `placement`，并报告被移除的 OAuth client 字段和含变量的 endpoint。生成包不附带另一份根目录 `mcp.json`，避免将 Codex MCP 字段误标为 portable Agent Plugins schema。

`codex/overrides/plugins/` 的文件在每次生成后覆盖目标包同路径的源拷贝。当前 pstack override 是 `setup-pstack`：它不再试图写 Cursor 的模型矩阵，而是遵循 Codex 的默认 subagent model/reasoning 配置边界。

## 5. 扩大到更完整的 Codex 版

建议按风险分批，不按 README 行数扫过去：

1. 先做纯 skill 插件：`teaching`、`cli-for-agent` 和 pstack 的小型工作流。
2. 再做审查类插件：`thermos`、`agent-compatibility`，重点核实 agent orchestration。
3. 单独处理 hooks：`ralph-loop`、`continual-learning`、`advisor`，逐个映射 Codex 生命周期事件。
4. 再研究 Cursor 产品能力：Canvas、Origin、Cursor SDK、cloud agent orchestration。
5. 第三方服务按 MCP server 逐项连接验证，并先做只读验证再开放写权限。

第三方 skill 的存在只是提示材料存在，不是与 Codex 的工具兼容证明。尤其 X、X Money、Gopuff、Google Workspace、Morpho 等 skill 可能内含特定工具名或产品端的权限确认流程；没有匹配的 Codex MCP tool 时，必须停在能力边界上，不能仅复述连接教程后假定已授权。

## 6. 分享给其他人的教程版

仓库中的教程可随 `codex/` 目录交付。若要把它变成独立公开仓库，再核对以下事项：

- 刷新源 marketplace 与第三方插件 manifest，保存分析日期和源 commit。
- 清楚标注发布包采用 Codex 原生兼容布局；若要发布 portable Agent Plugin，另行生成并验证根目录 `plugin.json`、`mcp.json` 及 OpenAI extension。
- 只发布生成器实际需要的源码；图片/品牌素材如要纳入，逐项核实权利，当前生成器不复制第三方 logo/assets。
- 保留每个复用包所附的 LICENSE。
- 不复制本机 `~/.codex`、token、`.env` 或本地插件 cache。
- 对外只描述已安装/连接/验证的范围；未完成 OAuth 的 connector 不写成“可直接用”。
- 给读者提供可复现实验与预期输出，而不只是静态迁移表。
