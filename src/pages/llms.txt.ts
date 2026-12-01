import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

// llms.txt:给 AI 的站点目录(约定格式)
export const GET: APIRoute = async ({ site }) => {
	const base = site?.origin ?? '';
	const docs = (await getCollection('docs')).filter((e) => e.id !== 'index');
	const lines = [
		'# AI 项目初始化',
		'',
		'> 新项目开工前先定好架构,再让 AI 动手:选模板、对比组件优缺点,生成项目初始化提示词。每个架构概念都有人话解释、不做会怎样,以及 C# 和 Python 的落地方案与成熟度。完整版中还包含每个模块可直接写入 AGENTS.md 的架构约束。',
		'',
		'## 词条与蓝图',
		...docs.map((e) => {
			const d = e.data as any;
			return `- [${e.data.title}](${base}/${e.id}/): ${d.oneLiner ?? e.data.description ?? ''}`;
		}),
		'',
		'## 完整内容',
		`- [全部词条纯文本](${base}/llms-full.txt)`,
	];
	return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
