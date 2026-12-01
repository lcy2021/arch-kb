import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { rules } from '../data/rules';

const clean = (s: string) =>
	s
		.replace(/^import .*$/gm, '')
		.replace(/<Concept \/>|<ImplTable \/>/g, '')
		.replace(/<\/?(Tabs|TabItem|Steps|CardGrid)[^>]*>/g, '')
		.replace(/<Aside[^>]*>/g, '> 注意:')
		.replace(/<\/Aside>/g, '')
		.replace(/<LinkCard[^>]*\/>/g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();

// llms-full.txt:全站内容的纯文本版,AI 一次读取即可
export const GET: APIRoute = async ({ site }) => {
	const base = site?.origin ?? '';
	const docs = (await getCollection('docs')).filter((e) => e.id !== 'index');
	const parts = docs.map((e) => {
		const d = e.data as any;
		const impl = Object.entries(d.impl ?? {})
			.map(([k, v]: [string, any]) => `- ${k === 'csharp' ? 'C#' : 'Python'}: ${v.lib} (${v.maturity})`)
			.join('\n');
		return [
			`# ${e.data.title}`,
			`URL: ${base}/${e.id}/`,
			d.oneLiner && `一句话: ${d.oneLiner}`,
			d.withoutIt && `不做会怎样: ${d.withoutIt}`,
			d.stage && `何时需要: ${d.stage}`,
			impl && `推荐实现:\n${impl}`,
			rules[e.id]?.length && `架构约束(可写入项目 AGENTS.md 的规则):\n${rules[e.id].map((r) => `- ${r}`).join('\n')}`,
			'',
			clean(e.body ?? ''),
		].filter((x) => x !== undefined && x !== false).join('\n');
	});
	return new Response(parts.join('\n\n---\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
