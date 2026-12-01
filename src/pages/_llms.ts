import { getCollection } from 'astro:content';
import { localizeDoc, getRules, getLanguages } from '../i18n/data';
import { lp, stageLabel, type Locale } from '../i18n/index';

// llms.txt / llms-full.txt 的共用实现(文件名以 _ 开头,不会生成路由)。
// 中文词条 id 形如 'data/orm',英文译文条目 id 带 'en/' 前缀;两种语言都以中文条目列表为准,英文再用译文或元数据覆盖。
const load = async (locale: Locale) => {
	const all = await getCollection('docs');
	const zh = all.filter((e) => !e.id.startsWith('en/') && e.id !== 'index');
	const translated = new Map(all.filter((e) => e.id.startsWith('en/')).map((e) => [e.id.slice(3), e]));
	return zh.map((e) => {
		const tr = locale === 'en' ? translated.get(e.id) : undefined;
		return { slug: e.id, body: tr ? tr.body : locale === 'en' ? '' : e.body, translated: !!tr, data: localizeDoc(locale, e.id, { ...(e.data as any), ...(tr?.data as any) }) as any };
	});
};

const T = {
	zh: {
		title: '# AI 工程底座',
		summary: '> 让 AI 写出稳定、安全、可维护的代码。选定架构与组件,生成 AGENTS.md、skills、CI 门禁与架构决策记录;每个主题都有不做的后果、各语言(Python、C#、Rust、Go、TypeScript)的落地方案,以及可写入 AGENTS.md 的架构约束。',
		list: '## 词条与蓝图', full: '## 完整内容', fullLink: '全部词条纯文本', note: '> 注意:',
		one: '一句话', without: '不做会怎样', when: '何时需要', impl: '推荐实现', rules: '架构约束(可写入项目 AGENTS.md 的规则)',
	},
	en: {
		title: '# AI Engineering Foundation',
		summary: '> Help AI write stable, secure, maintainable code. Pick your architecture and components, then generate AGENTS.md, skills, CI gates and architecture decision records. Every topic covers the consequences of skipping it, implementation guidance for Python, C#, Rust, Go and TypeScript, and architecture constraints you can put in AGENTS.md.',
		list: '## Topics and blueprints', full: '## Full content', fullLink: 'All topics as plain text', note: '> Note:',
		one: 'Summary', without: 'Without it', when: 'When you need it', impl: 'Recommended implementations',
		rules: 'Architecture constraints (rules you can put in a project AGENTS.md)',
	},
};

export async function llmsIndex(locale: Locale, site: URL | undefined) {
	const base = site?.origin ?? '';
	const t = T[locale];
	const docs = await load(locale);
	const lines = [
		t.title, '', t.summary, '',
		t.list,
		...docs.map((e) => `- [${e.data.title}](${base}${lp(locale, `/${e.slug}/`)}): ${e.data.oneLiner ?? e.data.description ?? ''}`),
		'',
		t.full,
		`- [${t.fullLink}](${base}${lp(locale, '/llms-full.txt')})`,
	];
	return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

export async function llmsFull(locale: Locale, site: URL | undefined) {
	const base = site?.origin ?? '';
	const t = T[locale];
	const rules = getRules(locale);
	const langs = getLanguages(locale);
	const clean = (s: string) =>
		s
			.replace(/^import .*$/gm, '')
			.replace(/<Concept \/>|<ImplTable \/>/g, '')
			.replace(/<\/?(Tabs|TabItem|Steps|CardGrid)[^>]*>/g, '')
			.replace(/<Aside[^>]*>/g, t.note)
			.replace(/<\/Aside>/g, '')
			.replace(/<LinkCard[^>]*\/>/g, '')
			.replace(/\n{3,}/g, '\n\n')
			.trim();
	const docs = await load(locale);
	const parts = docs.map((e) => {
		const d = e.data;
		const impl = Object.entries(d.impl ?? {})
			.map(([k, v]: [string, any]) => `- ${langs.find((l) => l.implKey === k)?.name ?? k}: ${v.lib} (${v.maturity})${locale === 'en' && v.note ? `: ${v.note}` : ''}`)
			.join('\n');
		return [
			`# ${d.title}`,
			`URL: ${base}${lp(locale, `/${e.slug}/`)}`,
			d.oneLiner && `${t.one}: ${d.oneLiner}`,
			d.withoutIt && `${t.without}: ${d.withoutIt}`,
			d.stage && `${t.when}: ${stageLabel(locale, d.stage)}`,
			impl && `${t.impl}:\n${impl}`,
			rules[e.slug]?.length && `${t.rules}:\n${rules[e.slug].map((r) => `- ${r}`).join('\n')}`,
			'',
			clean(e.body ?? ''),
		].filter((x) => x !== undefined && x !== false).join('\n');
	});
	return new Response(parts.join('\n\n---\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
