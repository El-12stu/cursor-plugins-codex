# Codex 移植与使用教程

完整移植教程位于[仓库首页 README](../../README.md)，包含 Cursor/Codex 能力映射、插件包结构、MCP 转换规则、pstack 适配、安装步骤和验证流程。

## 本机安装

在仓库根目录生成 marketplace 并安装 pstack：

```bash
npm run generate:codex
codex plugin marketplace add ./codex
codex plugin add pstack@cursor-plugins-codex
codex plugin list --marketplace cursor-plugins-codex
```

GitHub marketplace 的安装方式见根目录 README。marketplace 登记后可以按需安装插件；pstack 提供任务路由、工程 playbook 和专门 Skill。

## 插件包结构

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

manifest 声明 Codex 插件元数据、Skills 和 MCP 配置。`CODEX_ADAPTER.md` 对应 Cursor 工作流中的工具与路径。`codex/overrides/plugins/` 保存 Codex 专属内容，生成器负责组装完整安装包。

## 维护和验证

完成源内容或 override 修改后，在仓库根目录运行：

```bash
npm run generate:codex
npm run check
```

检查覆盖 Codex 生成目录、marketplace 与插件 manifest、MCP 转换、pstack Claude Code 生成树和完整测试套件。机器可读的当前报告位于 [`portability-report.json`](./portability-report.json)。
