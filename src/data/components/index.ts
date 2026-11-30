import type { Opt, Slot } from '../types';
import { docsLinks } from '../docs-links';

// 自动加载本目录下所有分层数据文件(以 _ 开头的范例文件和本文件除外)
const files = import.meta.glob<{ slots: Slot[] }>(['./*.ts', '!./_*.ts', '!./index.ts'], { eager: true });

export const optionsBySlug: Record<string, Opt[]> = {};
for (const f of Object.values(files)) {
	for (const s of f.slots) {
		if (optionsBySlug[s.slug]) throw new Error(`组件数据重复定义: ${s.slug}`);
		optionsBySlug[s.slug] = s.options.map((o) => ({ ...o, docs: o.docs ?? docsLinks[o.name] }));
	}
}
