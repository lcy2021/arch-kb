import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

const maturity = z.enum(['stable', 'growing', 'emerging']);
const impl = z.object({
	lib: z.string(),
	maturity,
	note: z.string().optional(),
});

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				// 一句话概述,用于卡片与 AI 检索
				oneLiner: z.string().optional(),
				// 不做会怎样(一句话)
				withoutIt: z.string().optional(),
				// 适用阶段
				stage: z.enum(['必须', '建议', '规模大了再做']).optional(),
				// 各语言推荐实现
				// 键与 src/data/languages.ts 的 implKey 一一对应
				impl: z.object({ csharp: impl.optional(), python: impl.optional(), typescript: impl.optional(), rust: impl.optional(), go: impl.optional() }).optional(),
			}),
		}),
	}),
};
