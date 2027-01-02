# PStack for Codex

这里是 PStack for Codex 的插件包和 marketplace 入口。仓库只发布一个插件：把 Cursor 官方 PStack 的工程工作流适配到 Codex。

完整的功能介绍、架构图、自动跟踪流程和本机安装说明见[仓库首页 README](../README.md)。

## 安装

```bash
codex plugin marketplace add El-12stu/pstack-for-codex \
  --sparse .agents/plugins \
  --sparse codex/plugins
codex plugin add pstack@pstack-for-codex
codex plugin list --marketplace pstack-for-codex
```

## 本地开发

在仓库根目录生成插件，并运行完整检查：

```bash
npm run generate:pstack
npm run check
```

`pstack/` 保存 Cursor 上游源码快照，`pstack/upstream.json` 记录上游版本和提交，`pstack/port.patch` 保存 Codex 专项适配。生成器据此构建 `codex/plugins/pstack/` 和根目录 marketplace 清单。

上游同步、适配边界和图表源文件请从[仓库首页](../README.md)进入。
