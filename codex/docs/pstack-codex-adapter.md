# pstack Codex 适配说明

pstack 保留原有 playbook、principle 和 Skill 的工程方法。此处说明这些流程在 Codex 中对应的工具与设置。

## 工作流入口

- `poteto-mode` 根据任务目标选择 playbook；按要求读取 `skills/<name>/SKILL.md`。
- playbook 中的 `Task` 由 Codex subagent 承担。委派说明应包含目标、工作范围、输入材料和验证方法。
- playbook 中的 todo list 使用 Codex 当前界面的计划控制，逐阶段更新结果。
- `AskQuestion` 对应直接向用户询问完成当前任务所需的信息。
- `Grep` 和 `Glob` 对应 `rg` 或当前工作区的搜索能力。

## 模型和并行任务

pstack 子代理默认继承当前 Codex 模型和 reasoning effort。`setup-pstack` Skill 可以查看 Codex 当前支持的设置，并配置 `[agents]` 默认值。Codex 的默认设置适用于子代理调用，不是按 playbook 角色分别保存的模型表。

独立工作可以拆给多个 subagent；整合时汇总各自的验证结果，再由主任务统一检查交付物。

## 路径和宿主功能

| Cursor 内容 | Codex 中的位置或操作 |
| --- | --- |
| `.cursor/rules` 项目约定 | 项目根目录 `AGENTS.md` |
| Cursor 用户设置 | Codex 用户设置 `~/.codex/config.toml` |
| `agents/*.md` | 作为 Codex subagent 委派说明的参考 |
| Cursor Automations、Bugbot 和 cloud agents | 映射到 Codex 中用途相同的自动化、审查及 subagent 工作流 |
| Cursor Canvas | 使用 Codex 中适合该结果的文档或可视化方式 |

MCP 操作以 Codex 当前加载的服务工具及其参数为准。服务连接从插件 `.mcp.json` 读取；账户授权、token 环境变量和 tenant endpoint 按服务配置后即可供 pstack 工作流使用。
