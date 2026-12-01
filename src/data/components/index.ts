import type { Opt, Slot } from '../types';
import { docsLinks } from '../docs-links';

// 自动加载本目录下所有分层数据文件(以 _ 开头的范例文件和本文件除外)
const files = import.meta.glob<{ slots?: Slot[]; extensions?: Slot[]; integrations?: Record<string, [string, string, string]> }>(['./*.ts', '!./_*.ts', '!./index.ts'], { eager: true });

// slots:本文件独占的功能位(slug 不得重复)。extensions:向其他文件已定义的功能位追加选项(如各语言专属组件)。
export const optionsBySlug: Record<string, Opt[]> = {};
for (const f of Object.values(files)) {
	for (const s of f.slots ?? []) {
		if (optionsBySlug[s.slug]) throw new Error(`组件数据重复定义: ${s.slug}`);
		optionsBySlug[s.slug] = s.options.map((o) => ({ ...o, docs: o.docs ?? docsLinks[o.name] }));
	}
}
for (const f of Object.values(files)) {
	for (const s of f.extensions ?? []) {
		const base = optionsBySlug[s.slug];
		if (!base) throw new Error(`扩展的功能位不存在: ${s.slug}`);
		for (const o of s.options) {
			if (base.some((x) => x.id === o.id)) throw new Error(`组件 id 重复: ${s.slug}/${o.id}`);
			base.push({ ...o, docs: o.docs ?? docsLinks[o.name] });
		}
	}
}

// 语言无关组件在各语言下的接入说明(ext-libs.ts):键为 "slug/组件 id",值为 [ts, java, go]
for (const f of Object.values(files) as { integrations?: Record<string, [string, string, string]> }[]) {
	for (const [key, [ts, java, go]] of Object.entries(f.integrations ?? {})) {
		const at = key.lastIndexOf('/');
		const o = optionsBySlug[key.slice(0, at)]?.find((x) => x.id === key.slice(at + 1));
		if (!o) throw new Error(`接入说明指向不存在的组件: ${key}`);
		if (o.lang) throw new Error(`语言专属组件不需要补接入说明: ${key}`);
		if (ts && !o.ts) o.ts = ts;
		if (java && !o.java) o.java = java;
		if (go && !o.go) o.go = go;
	}
}
