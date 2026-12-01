// 站点 i18n 基础:中文为默认语言(根路径),英文在 /en/ 下。
// 约定:数据文件保持中文原样;英文译文放在 src/i18n/en/*,由 src/i18n/data.ts 按语言合并。
export type Locale = 'zh' | 'en';
export const locales: Locale[] = ['zh', 'en'];
export const htmlLang: Record<Locale, string> = { zh: 'zh-CN', en: 'en' };

/** 从路径判断语言:/en 或 /en/... 为英文,其余为中文 */
export const localeOf = (pathname: string): Locale => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'zh');

/** 站内链接加语言前缀:lp('en','/start/') → '/en/start/';lp('en','/#studio') → '/en/#studio';中文原样返回 */
export const lp = (locale: Locale, path: string): string => {
	const p = path.startsWith('/') ? path : `/${path}`;
	return locale === 'en' ? `/en${p}` : p;
};

/** 去掉 /en 前缀与首尾斜杠,得到词条 slug:'/en/data/orm/' → 'data/orm' */
export const slugOf = (hrefOrId: string): string => hrefOrId.replace(/^\/?en(?=\/|$)/, '').replace(/^\/|\/$/g, '');

/** 就地二选一:const t = pick(locale); t('中文', 'English') */
export const pick = (locale: Locale) => <T>(zh: T, en: T): T => (locale === 'en' ? en : zh);

/** 侧边栏分组名译文(中文名 → 英文名),astro.config.mjs 与 routeData.ts 共用 */
export const groupNames: Record<string, string> = {
	'怎么用': 'Getting started',
	'前端': 'Frontend',
	'怎么组织代码': 'Code organization',
	'数据': 'Data',
	'接口': 'API',
	'配套服务': 'Supporting services',
	'安全': 'Security',
	'性能': 'Performance',
	'上线与运维': 'Release & operations',
	'场景示例': 'Scenario examples',
};
export const groupNameToZh: Record<string, string> = Object.fromEntries(Object.entries(groupNames).map(([zh, en]) => [en, zh]));

/** 词条"适用阶段"(frontmatter.stage,中文枚举)的显示名;逻辑判断仍用中文枚举值 */
export const stageLabel = (locale: Locale, stage: string): string =>
	locale === 'en' ? ({ '必须': 'Required', '建议': 'Recommended', '规模大了再做': 'When you scale' } as Record<string, string>)[stage] ?? stage : stage;
