# AI 工程底座

让 AI 写出稳定、安全、可维护的代码:选定架构与组件,生成 AGENTS.md、skills、CI 门禁与架构决策记录。

站点：https://www.cycontent.top

## 功能

- 首页架构工作台：选择模板（默认：个人站点 / Astro）、编辑架构图、对比组件,按 AI 工具生成项目文件(AGENTS.md + skills + docs/architecture.md + 启动提示词;选 Cursor 时额外生成 `.cursor/rules/*.mdc`,可打包 zip)
- 语言优先:先选后端语言(Python / C# / Rust / Go / TypeScript),框架与组件再按语言过滤;界面可选服务端渲染、全栈框架或独立前端
- 9 个文档主题：架构、API、数据、中间件、安全、性能、运维、前端、蓝图
- SEO：sitemap、`og:image`、`llms.txt` / `llms-full.txt`

## 技术栈

- [Astro](https://astro.build) + [Starlight](https://starlight.astro.build)
- 静态输出（`dist/`），Pagefind 搜索（仅生产构建可用）

## 安装

```bash
npm install
```

## 使用方法

| 命令 | 作用 |
| :--- | :--- |
| `npm run dev` | 本地开发，访问 `http://localhost:4321` |
| `npm run build` | 生产构建，输出到 `./dist/` |
| `npm run preview` | 本地预览生产构建 |
| `node scripts/check-links.mjs` | 检查链接 |
| `node scripts/check-rules.mjs` | 校验 `src/data/rules.ts` 与架构图模块一一对应 |
| `node scripts/make-og.mjs` | 重新生成 `public/og.png` |
| `node --experimental-strip-types scripts/test-pack.mjs` | 对每个模板生成文件包并检查关键不变量 |

搜索仅在 `build` / `preview`（或已部署的站点）中可用，`dev` 下不可用。

可选：如果域名与默认值不同，构建前设置 `SITE_URL`。

```bash
# Windows PowerShell
$env:SITE_URL="https://www.cycontent.top"; npm run build
```

## 部署

1. 运行 `npm run build`
2. 把 `dist/` 下的所有文件上传到静态主机 / Nginx 网站根目录
3. 将域名指向该主机；主站使用 `www.cycontent.top`，裸域建议 301 跳转到 www，且页脚的备案链接可见

打包后也可使用现成的压缩包：`arch-kb-dist.zip`（内容为 `dist/`）。

Nginx 配置示例：

```nginx
server {
  listen 80;
  server_name www.cycontent.top;
  root /var/www/arch-kb;
  index index.html;
  location / {
    try_files $uri $uri/ $uri.html /404.html;
  }
}

# 裸域跳转到 www
server {
  listen 80;
  server_name cycontent.top;
  return 301 https://www.cycontent.top$request_uri;
}
```

Caddy 配置示例：

```caddy
cycontent.top {
  redir https://www.cycontent.top{uri} permanent
}

www.cycontent.top {
  root * /var/www/arch-kb
  file_server
  try_files {path} {path}/ {path}.html /404.html
}
```

## 项目结构

```
.
├── public/                 # 静态资源（favicon、og.png、备案图标、robots.txt）
├── scripts/                # check-links.mjs、make-og.mjs
├── src/
│   ├── components/         # Builder、Hero、FAQ、图表组件、Footer 覆盖等
│   ├── content/docs/       # MDX 文档（中文根路径；英文在 docs/en/，与中文一一对应）
│   ├── data/               # 工作台数据：模板、components/*、运行时版本、文档链接、图标
│   ├── i18n/               # 语言工具与英文覆盖层（components / rules / builder / docs-meta）
│   ├── pages/              # llms.txt / llms-full.txt（含 /en/）
│   ├── styles/             # custom / builder / diagrams / tech 样式
│   └── content.config.ts
├── astro.config.mjs
├── package.json
└── dist/                   # 生产构建输出（构建后生成）
```

## 贡献 / 开发指南

- 面向开发者的文档和提交信息使用英文；面向最终用户的界面与词条提供中英双语（默认中文根路径，英文在 `/en/`）
- 中文文档在 `src/content/docs/`，英文正文在 `src/content/docs/en/`；工作台英文文案覆盖层在 `src/i18n/en/`
- `stage` 等逻辑枚举保持中文原值（`必须` / `建议` / `规模大了再做`），展示名由 `stageLabel` 翻译
- 工作台的组件数据位于 `src/data/components/`，运行时版本位于 `src/data/stack.ts`（版本过期时请更新默认值）
- 当 UI / 内容改动影响安装、运行或部署步骤时，请同步更新本 README

## 更新记录

- 后端语言：去掉 Java，改为 Rust(Axum / Actix Web)；展示顺序为 Python → C# → Rust → Go → TypeScript
- 完成英文 i18n：53 篇词条 MDX、`/en/` 路由、工作台覆盖层与 `llms.txt` 英文化
- 布局下限为平板宽度（`min-width: 48rem`）；首页窄屏菜单、Studio 防溢出、对照表可横滑
- 首页架构工作台 + FAQ + 备案页脚（ICP + 公安）
- 静态构建，含 Pagefind 搜索索引和 sitemap
- 文档配图、侧边栏图标、品牌 logo、官方文档链接
- 前后端框架模块、按模板的默认值、`og:image`、精简的文档描述
