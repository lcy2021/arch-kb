// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { layers } from './src/data/builder.ts';
import { groupNames } from './src/i18n/index.ts';

// 首访按浏览器语言选择:中文浏览器留在根路径,其余进 /en/。
// 只在没有记录(localStorage.lang)时跳转;之后以当前所在语言为准并记住,用户从语言选择器切换即生效。
const LANG_SCRIPT = String.raw`(function(){try{var p=location.pathname,cur=/^\/en(\/|$)/.test(p)?'en':'zh';
if(!localStorage.getItem('lang')){var n=(navigator.languages&&navigator.languages[0])||navigator.language||'zh-CN';var want=/^zh/i.test(n)?'zh':'en';
if(want!==cur){var t=want==='en'?'/en'+p:(p.replace(/^\/en/,'')||'/');location.replace(t+location.search+location.hash);return;}}
localStorage.setItem('lang',cur);}catch(e){}})();`;

const group = (zh, items) => {
	const en = groupNames[zh];
	if (!en) throw new Error(`Missing groupNames entry for sidebar group: ${zh}`);
	return { label: zh, translations: { en }, items };
};

// 部署前改成你的真实域名,或设置环境变量 SITE_URL
// 改成你的 GitHub 仓库地址
const GITHUB_URL = process.env.GITHUB_URL ?? 'https://github.com/lcy2021/arch-kb';

const SITE = process.env.SITE_URL ?? 'https://www.cycontent.top';

export default defineConfig({
	site: SITE,
	integrations: [
		starlight({
			title: { 'zh-CN': 'AI 工程底座', en: 'AI Engineering Foundation' },
			logo: { src: './src/assets/logo.svg', alt: '' },
			description: '让 AI 写出稳定、安全、可维护的代码:选定架构与组件,生成 AGENTS.md、skills 与 CI 门禁,附 40 余个工程主题的选型对比与落地做法。',
			defaultLocale: 'root',
			locales: { root: { label: '简体中文', lang: 'zh-CN' }, en: { label: 'English', lang: 'en' } },
			routeMiddleware: './src/routeData.ts',
			head: [
				{ tag: 'meta', attrs: { name: 'keywords', content: 'Web架构,后端架构,数据库迁移,幂等,限流,缓存,认证授权,AGENTS.md,Python,C#,Rust,Go,TypeScript,Axum,Actix Web,FastAPI,NestJS' } },
				{ tag: 'script', content: LANG_SCRIPT },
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
			markdown: { headingLinks: false },
			lastUpdated: false,
			tableOfContents: false,
			sidebar: [
				// 分组顺序与组内词条顺序与首页架构图 layers 保持一致
				{ label: '怎么用', translations: { en: groupNames['怎么用'] }, slug: 'start' },
				...layers.map((l) => group(l.name, l.slugs.map((slug) => ({ slug })))),
				group('场景示例', [{ slug: 'blueprints/web-app-with-login' }]),
			],
		}),
	],
});
