# 重新生成架构图

首页嵌入 PNG，Mermaid 源文件与图片放在一起。修改图后，从仓库根目录渲染并检查文字和连线：

```bash
for source in docs/architecture/pstack-*.mmd; do
  npx --yes @mermaid-js/mermaid-cli@11.12.0 \
    -i "$source" -o "${source%.mmd}.png" -w 1200 -s 2 -b white
done
```

如果机器已经安装 Chrome，可以设置 `PUPPETEER_EXECUTABLE_PATH` 指向它并用 `PUPPETEER_SKIP_DOWNLOAD=true` 跳过 Puppeteer 的浏览器下载。中文缺字时，先安装系统中文字体再渲染。
