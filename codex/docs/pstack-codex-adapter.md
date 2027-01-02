# pstack 在 Codex 里怎么跑

完整安装步骤和用法在[仓库首页](../../README.md#pstack-for-codex)。Codex 需要遵循的工具、路径、权限和调度约定，跟着安装包一起放进 [CODEX.md](../plugins/pstack/CODEX.md)。

pstack 从 `$pstack:poteto-mode` 进入。入口根据任务选择 playbook，再读取这次需要的工程原则和 Skill。大多数 Skill 设为显式调用；用户直接点名，或由 playbook 读取。`$pstack:setup-pstack` 单独管理存放于 `~/.codex/pstack-models.md` 的角色模型和推理预算。

子代理第一步读工作协定 `worker.md`。代码编写和独立复核由不同角色承担；并行修改时分开 worktree。PR 监看通过 `gh` 查询，Benny 通过 Codex 调度与本地 ledger 维护进度。

上游目录 `pstack/` 保持原样，`codex/pstack/port.patch` 保留移植差异。更新时先按目录版本取新源码，再应用补丁、重新生成并运行检查。可以用[版本记录](../pstack/upstream.json)查看当前安装包基于上游哪一次提交。

## 维护 Codex 补丁

从仓库根目录运行下面几步，在临时目录里展开上游源码和当前补丁：

```bash
repo="$PWD"
port_workdir="$(mktemp -d)"
cp -R pstack/. "$port_workdir/"
cd "$port_workdir"
git init -q
git add -f -- .
upstream_tree="$(git write-tree)"
git apply --index --whitespace=nowarn "$repo/codex/pstack/port.patch"
```

在临时目录修改需要适配的文件。改完检查差异，再把补丁写回仓库：

```bash
git add -f -- .
git diff --cached "$upstream_tree"
git diff --cached --binary --full-index --no-renames "$upstream_tree" > "$repo/codex/pstack/port.patch"
cd "$repo"
npm run generate:pstack && npm run check
```
