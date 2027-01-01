# 配置 pstack 的模型角色

安装后开启新会话，运行 `$pstack:setup-pstack`。它用 `~/.codex/pstack-models.md` 记录代码、探索、审查、交叉评审和验证角色的模型及推理预算。已有设置会被保留；没有指定的角色使用工作流默认值。`inherit-parent` 或 `auto` 让该角色沿用当前会话的配置。

选择模型时以 Codex 当前子代理支持的参数为准。同一角色切换预算时，只调整推理强度，除非主动换模型。希望在 Codex 里按名字选择 `poteto-agent` 或 `comment-sicko` 时，可以要求 setup 安装内置的角色定义。

完整步骤在[安装包内的 Skill](../plugins/pstack/skills/setup-pstack/SKILL.md)。
