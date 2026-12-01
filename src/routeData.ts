import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { groupIcons, pageIcons } from './data/icons';
import { groupNameToZh, htmlLang, localeOf, slugOf, type Locale } from './i18n/index';
import { localizeDoc } from './i18n/data';

// 侧边栏给分组和词条加图标;英文版没有译文的词条用 docs-meta 里的英文标题。
// getSidebar 的结果会在页面间复用,所以这里复制出新树再改标签,避免重复加前缀。
const iconize = (entries: any[], locale: Locale): any[] =>
	entries.map((e) => {
		if (e.type === 'group') {
			const icon = groupIcons[e.label] ?? groupIcons[groupNameToZh[e.label]];
			return { ...e, label: icon ? `${icon} ${e.label}` : e.label, entries: iconize(e.entries, locale) };
		}
		const slug = slugOf(String(e.href));
		const icon = pageIcons[slug];
		const title = locale === 'en' ? (localizeDoc(locale, slug, { title: e.label }) as any).title : e.label;
		return { ...e, label: icon ? `${icon} ${title}` : title };
	});

// 为每个页面追加结构化数据(JSON-LD),供搜索引擎和 AI 引擎理解
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const locale = localeOf(context.url.pathname);
	route.sidebar = iconize(route.sidebar, locale);
	// 上一页/下一页的标题在中间件之前就算好了,英文版也要换成英文标题
	if (locale === 'en') {
		for (const k of ['prev', 'next'] as const) {
			const l = route.pagination[k];
			if (l) route.pagination[k] = { ...l, label: (localizeDoc(locale, slugOf(l.href), { title: l.label }) as any).title };
		}
	}
	const { entry, head } = route;
	const slug = slugOf(entry.id);
	// 英文页若回退到中文正文,标题与描述仍用英文元数据
	if (locale === 'en') {
		const m = localizeDoc(locale, slug, entry.data as any);
		route.entry = { ...entry, data: m } as any;
		for (const h of head) if (h.tag === 'title') h.content = `${(m as any).title} | AI Engineering Foundation`;
	}
	head.push({ tag: 'meta', attrs: { property: 'og:locale', content: locale === 'en' ? 'en_US' : 'zh_CN' } });
	const site = context.site?.origin ?? '';
	const url = new URL(context.url.pathname, site || context.url.origin).href;
	const d = (route.entry.data as any);
	const isHome = slug === 'index';
	const siteName = locale === 'en' ? 'AI Engineering Foundation' : 'Web 架构词典';
	const inLanguage = htmlLang[locale];

	const ld: any = isHome
		? { '@context': 'https://schema.org', '@type': 'WebSite', name: siteName, url, inLanguage,
			description: d.description }
		: {
			'@context': 'https://schema.org',
			'@type': 'TechArticle',
			headline: d.title,
			description: d.oneLiner ?? d.description,
			url,
			inLanguage,
			about: d.title,
			isPartOf: { '@type': 'WebSite', name: siteName, url: site },
			proficiencyLevel: 'Beginner',
		};
	head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(ld) });

	// 词条页:额外输出 FAQ,直接回答"是什么 / 不做会怎样",利于被 AI 摘录引用
	if (d.oneLiner && d.withoutIt) {
		const faq = {
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			mainEntity: [
				{ '@type': 'Question', name: locale === 'en' ? `What is ${d.title}?` : `什么是${d.title}?`, acceptedAnswer: { '@type': 'Answer', text: d.oneLiner } },
				{ '@type': 'Question', name: locale === 'en' ? `What happens without ${d.title}?` : `不做${d.title}会怎样?`, acceptedAnswer: { '@type': 'Answer', text: d.withoutIt } },
			],
		};
		head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(faq) });
	}
});
