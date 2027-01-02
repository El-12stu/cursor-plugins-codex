# 架构图

主 README 展示上游关系、任务运行和自动更新三张图。每张图的 Mermaid 源码与 PNG 放在同一目录。修改源码后，从仓库根目录重新渲染，再检查文字和连线：

```bash
for source in docs/architecture/pstack-*.mmd; do
  npx --yes @mermaid-js/mermaid-cli@11.12.0 \
    -i "$source" -o "${source%.mmd}.png" -w 1200 -s 2 -b white
done
```

机器已有 Chrome 时，可以设置 `PUPPETEER_EXECUTABLE_PATH` 并用 `PUPPETEER_SKIP_DOWNLOAD=true` 跳过 Puppeteer 的浏览器下载。中文缺字时，安装系统中文字体后再渲染。
