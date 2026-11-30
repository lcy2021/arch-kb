# AI 项目架构清单

不懂技术也能让 AI 做出更稳定的项目：选模板、编辑架构图、对比组件优缺点，一键生成不漏项的提示词。

站点：https://cycontent.top

## Tech Stack

- [Astro](https://astro.build) + [Starlight](https://starlight.astro.build)
- Static output (`dist/`), Pagefind search (production build only)

## Installation & Setup

```bash
npm install
```

## Usage / How to Run

| Command | Action |
| :------ | :----- |
| `npm run dev` | Local development at `http://localhost:4321` |
| `npm run build` | Production build to `./dist/` |
| `npm run preview` | Preview the production build locally |

Search works only after `build` / `preview` (or on the deployed site), not in `dev`.

Optional: set `SITE_URL` before build if the domain differs from the default.

```bash
# Windows PowerShell
$env:SITE_URL="https://cycontent.top"; npm run build
```

## Deploy

1. Run `npm run build`
2. Upload everything under `dist/` to your static host / Nginx web root
3. Point the domain to that host; ensure both apex and `www` (if used) serve the same site with footer beian links visible

A ready-made archive is also available after packaging: `arch-kb-dist.zip` (contents of `dist/`).

Example Nginx root:

```nginx
server {
  listen 80;
  server_name cycontent.top;
  root /var/www/arch-kb;
  index index.html;
  location / {
    try_files $uri $uri/ $uri.html /404.html;
  }
}
```

## Project Structure

```
.
├── public/                 # Static assets (favicon, beian icon, robots.txt)
├── src/
│   ├── components/         # Builder, Hero, FAQ, Footer override, etc.
│   ├── content/docs/       # Markdown/MDX docs
│   ├── styles/             # custom / builder / tech CSS
│   └── content.config.ts
├── astro.config.mjs
├── package.json
└── dist/                   # Production output (after build)
```

## Contribution / Development Guide

- Prefer English for developer-facing docs and commits; end-user copy stays Chinese
- Content lives in `src/content/docs/`; homepage composition is in `src/content/docs/index.mdx`
- After UI/content changes that affect install, run, or deploy steps, keep this README in sync

## Changelog / Progress

- Homepage architecture studio + FAQ + beian footer (ICP + 公安)
- Static build with Pagefind search index and sitemap
