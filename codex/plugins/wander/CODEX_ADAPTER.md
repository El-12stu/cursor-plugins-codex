# Codex 宿主适配说明

插件中的 Skill 保留原有工作方法。本说明把其中的 Cursor 工具、路径和运行时概念对应到 Codex。

| Cursor 工作流 | Codex 对应方式 |
| --- | --- |
| 调用另一个 `/skill` | 选择对应的已安装 Skill，或读取包内 `skills/<name>/SKILL.md` |
| `Task`、`subagent_type` | 按任务使用 Codex subagent；把 `agents/*.md` 中需要的约定写入委派说明 |
| `AskQuestion` | 用自然语言向用户提出当前任务需要的信息 |
| `todolist` | 使用当前 Codex 界面的计划和进度功能；任务阶段也可列在回复中 |
| `Grep`、`Glob` | 在仓库中使用 `rg` 或当前界面的搜索能力 |
| `.mdc` rules | 将项目长期约定整理进仓库 `AGENTS.md` |
| Cursor hooks | 按 Codex 事件和 hook 配置重新定义相同的工作目标 |
| Automations、Bugbot、Canvas、cloud agents | 在 Codex 中使用服务目标相符的自动化、审查、Canvas 或 agent 能力 |
| Cursor model slug | 使用当前 Codex 选择的模型和 subagent 配置 |
| `~/.cursor` 配置 | Codex 用户设置位于 `~/.codex/config.toml`；仓库约定放在 `AGENTS.md` |

MCP Skill 按 Codex 当前列出的 server 工具和参数执行。`.mcp.json` 提供连接地址、transport 和环境变量映射；服务账户授权和租户参数按服务文档填入 Codex。插件包只保存字段名，不保存用户密钥。

完整的源组件分析、MCP 转换说明和验证步骤见[仓库首页 README](https://github.com/El-12stu/cursor-plugins-codex/blob/main/README.md)。
