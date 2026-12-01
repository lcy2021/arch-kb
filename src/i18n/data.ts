// 按语言取数据:中文直接用原数据文件;英文 = 原数据 + src/i18n/en/* 的覆盖层(缺项回退中文)。
// 覆盖层文件用 import.meta.glob 加载,某个文件暂未提供时不会导致构建失败。
import type { Opt } from '../data/types';
import { optionsBySlug } from '../data/components/index';
import { languages as zhLanguages, type Language, type LangId } from '../data/languages';
import { rules as zhRules } from '../data/rules';
import { layers as zhLayers, presets as zhPresets } from '../data/builder';
import type { Locale } from './index';

type Mod = Record<string, any>;
const load = (g: Record<string, Mod>) => Object.values(g);

// ── 组件:键 "slug/组件id" → 要覆盖的字段(name/kind/summary/pros/cons/bestFor/avoidWhen/cost/rules/stackPrompt 与各语言接入 py/cs/ts/java/go)
const compFiles = load(import.meta.glob('./en/components-*.ts', { eager: true }) as Record<string, Mod>);
// 同一个键可能出现在多个文件里(如 ext-libs 的接入说明与主数据文件),按键合并字段,不能整条覆盖
const enComp: Record<string, Partial<Opt>> = {};
for (const m of compFiles) for (const [k, v] of Object.entries(m.en ?? {})) enComp[k] = { ...enComp[k], ...(v as Partial<Opt>) };

const optCache = new Map<Locale, Record<string, Opt[]>>();
export function getOptionsBySlug(locale: Locale): Record<string, Opt[]> {
	if (locale === 'zh') return optionsBySlug;
	let r = optCache.get(locale);
	if (!r) {
		r = Object.fromEntries(Object.entries(optionsBySlug).map(([slug, opts]) => [slug, opts.map((o) => ({ ...o, ...(enComp[`${slug}/${o.id}`] ?? {}) }))]));
		optCache.set(locale, r);
	}
	return r;
}

// ── 词条元数据:slug → { title, description, oneLiner, withoutIt, impl: { python: { note } ... } }
const metaFiles = load(import.meta.glob('./en/docs-meta.ts', { eager: true }) as Record<string, Mod>);
const enMeta: Record<string, any> = Object.assign({}, ...metaFiles.map((m) => m.en ?? {}));
/** 返回覆盖后的词条字段(英文缺项回退传入的中文 data) */
export function localizeDoc<T extends Record<string, any>>(locale: Locale, slug: string, data: T): T {
	if (locale === 'zh') return data;
	const m = enMeta[slug];
	if (!m) return data;
	const impl = data.impl && m.impl
		? Object.fromEntries(Object.entries(data.impl).map(([k, v]: [string, any]) => [k, { ...v, ...(m.impl[k] ?? {}) }]))
		: data.impl;
	return { ...data, ...m, impl };
}

// ── 规则:slug → string[](条数与顺序须与中文一致)
const ruleFiles = load(import.meta.glob('./en/rules.ts', { eager: true }) as Record<string, Mod>);
const enRules: Record<string, string[]> = Object.assign({}, ...ruleFiles.map((m) => m.en ?? {}));
export const getRules = (locale: Locale): Record<string, string[]> => (locale === 'zh' ? zhRules : { ...zhRules, ...enRules });

// ── 架构图分层与场景预设:{ layers: { key: {name, desc} }, presets: { key: {name, desc} } }
const bFiles = load(import.meta.glob('./en/builder.ts', { eager: true }) as Record<string, Mod>);
const enLayers: Record<string, any> = Object.assign({}, ...bFiles.map((m) => m.layers ?? {}));
const enPresets: Record<string, any> = Object.assign({}, ...bFiles.map((m) => m.presets ?? {}));
export const getLayers = (locale: Locale) => (locale === 'zh' ? zhLayers : zhLayers.map((l) => ({ ...l, ...(enLayers[l.key] ?? {}) })));
export const getPresets = (locale: Locale) => (locale === 'zh' ? zhPresets : zhPresets.map((p) => ({ ...p, ...(enPresets[p.key] ?? {}) })));

// ── 语言注册表:覆盖层 en: Record<LangId, 深度部分对象>。数组里的元素若有 id 则按 id 合并,否则整体替换。
const langFiles = load(import.meta.glob('./en/languages.ts', { eager: true }) as Record<string, Mod>);
const enLang: Record<string, any> = Object.assign({}, ...langFiles.map((m) => m.en ?? {}));
const merge = (base: any, over: any): any => {
	if (over === undefined) return base;
	if (Array.isArray(base) && Array.isArray(over)) {
		const byId = base.length > 0 && base.every((x) => x && typeof x === 'object' && 'id' in x);
		return byId ? base.map((b) => merge(b, over.find((o) => o?.id === b.id))) : over;
	}
	if (base && over && typeof base === 'object' && typeof over === 'object') {
		return Object.fromEntries(Object.keys({ ...base, ...over }).map((k) => [k, merge(base[k], over[k])]));
	}
	return over;
};
export function getLanguages(locale: Locale): Language[] {
	return locale === 'zh' ? zhLanguages : zhLanguages.map((l) => merge(l, enLang[l.id]));
}
export const getLangById = (locale: Locale): Record<LangId, Language> =>
	Object.fromEntries(getLanguages(locale).map((l) => [l.id, l])) as Record<LangId, Language>;
