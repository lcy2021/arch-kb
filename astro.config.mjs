// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// 部署前改成你的真实域名,或设置环境变量 SITE_URL
// 改成你的 GitHub 仓库地址
const GITHUB_URL = process.env.GITHUB_URL ?? 'https://github.com/lcy2021/arch-kb';

const SITE = process.env.SITE_URL ?? 'https://www.cycontent.top';

export default defineConfig({
	site: SITE,
	integrations: [
		starlight({
			title: 'AI 项目架构清单',
			logo: { src: './src/assets/logo.svg', alt: '' },
			description: '不懂技术也能让 AI 做出稳定的项目:选场景、看架构图、一键生成不漏项的 AI 提示词,附 50 个概念的人话解释。',
			defaultLocale: 'root',
			locales: { root: { label: '简体中文', lang: 'zh-CN' } },
			routeMiddleware: './src/routeData.ts',
			head: [
				{ tag: 'meta', attrs: { name: 'keywords', content: 'Web架构,后端架构,数据库迁移,幂等,限流,缓存,认证授权,C#,Python,ASP.NET Core,FastAPI' } },
				{ tag: 'meta', attrs: { property: 'og:locale', content: 'zh_CN' } },
				{ tag: 'meta', attrs: { property: 'og:image', content: `${SITE}/og.png` } },
				{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
				{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
				{ tag: 'meta', attrs: { name: 'twitter:image', content: `${SITE}/og.png` } },
			],
			customCss: ['./src/styles/custom.css', './src/styles/builder.css', './src/styles/tech.css', './src/styles/diagrams.css'],
			components: {
				Header: './src/components/Header.astro',
				PageFrame: './src/components/PageFrame.astro',
				MobileMenuFooter: './src/components/MobileMenuFooter.astro',
				ThemeProvider: './src/components/ThemeProvider.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
				Footer: './src/components/Footer.astro',
				SocialIcons: './src/components/SocialIcons.astro',
			},
			social: [{ icon: 'github', label: 'GitHub', href: GITHUB_URL }],
			lastUpdated: false,
			sidebar: [
				{ label: '怎么用', items: [{ slug: 'start' }] },
				{ label: '前端', items: [{ autogenerate: { directory: 'frontend' } }] },
				{ label: '怎么组织代码', items: [{ autogenerate: { directory: 'architecture' } }] },
				{ label: '数据', items: [{ autogenerate: { directory: 'data' } }] },
				{ label: '接口', items: [{ autogenerate: { directory: 'api' } }] },
				{ label: '配套服务', items: [{ autogenerate: { directory: 'middleware' } }] },
				{ label: '安全', items: [{ autogenerate: { directory: 'security' } }] },
				{ label: '性能', items: [{ autogenerate: { directory: 'performance' } }] },
				{ label: '上线与运维', items: [{ autogenerate: { directory: 'ops' } }] },
				{ label: '场景示例', items: [{ autogenerate: { directory: 'blueprints' } }] },
			],
		}),
	],
});
