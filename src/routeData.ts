import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { groupIcons, pageIcons } from './data/icons';

// 侧边栏给分组和词条加图标。getSidebar 的结果会在页面间复用,所以这里复制出新树再改标签,避免重复加前缀。
const iconize = (entries: any[]): any[] =>
	entries.map((e) => {
		if (e.type === 'group') {
			const icon = groupIcons[e.label];
			return { ...e, label: icon ? `${icon} ${e.label}` : e.label, entries: iconize(e.entries) };
		}
		const slug = String(e.href).replace(/^\/|\/$/g, '');
		const icon = pageIcons[slug];
		return icon ? { ...e, label: `${icon} ${e.label}` } : e;
	});

// 为每个页面追加结构化数据(JSON-LD),供搜索引擎和 AI 引擎理解
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	route.sidebar = iconize(route.sidebar);
	const { entry, head } = route;
	const site = context.site?.origin ?? '';
	const url = new URL(context.url.pathname, site || context.url.origin).href;
	const d = entry.data as any;
	const isHome = entry.id === 'index';

	const ld: any = isHome
		? { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Web 架构词典', url, inLanguage: 'zh-CN',
			description: entry.data.description }
		: {
			'@context': 'https://schema.org',
			'@type': 'TechArticle',
			headline: entry.data.title,
			description: d.oneLiner ?? entry.data.description,
			url,
			inLanguage: 'zh-CN',
			about: entry.data.title,
			isPartOf: { '@type': 'WebSite', name: 'Web 架构词典', url: site },
			proficiencyLevel: 'Beginner',
		};
	head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(ld) });

	// 词条页:额外输出 FAQ,直接回答"是什么 / 不做会怎样",利于被 AI 摘录引用
	if (d.oneLiner && d.withoutIt) {
		const faq = {
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			mainEntity: [
				{ '@type': 'Question', name: `什么是${entry.data.title}?`, acceptedAnswer: { '@type': 'Answer', text: d.oneLiner } },
				{ '@type': 'Question', name: `不做${entry.data.title}会怎样?`, acceptedAnswer: { '@type': 'Answer', text: d.withoutIt } },
			],
		};
		head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(faq) });
	}
});
