# Cursor Plugins for Codex

这是项目生成的 Codex marketplace，包含 608 个插件包：17 个第一方工作流和 591 个第三方服务集成。完整的项目分析、Codex 适配说明和从头移植教程统一放在[仓库首页 README](../README.md)。

## 安装

在仓库根目录执行：

```bash
codex plugin marketplace add ./codex
codex plugin add pstack@cursor-plugins-codex
codex plugin list --marketplace cursor-plugins-codex
```

GitHub marketplace 可用以下命令登记：

```bash
codex plugin marketplace add El-12stu/cursor-plugins-codex \
  --sparse .agents/plugins \
  --sparse codex/plugins
```

## 更新本地生成物

在仓库根目录修改 Cursor 源插件或 `codex/overrides/plugins/` 后，重新生成并检查：

```bash
npm run generate:codex
npm run check:generated
```

每个第一方插件目录内的 `CODEX_ADAPTER.md` 说明其 Cursor 工作流在 Codex 中的对应方式。完整源项目分析与移植步骤见[仓库首页 README](../README.md)。
