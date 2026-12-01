// 冒烟测试:对 每种语言 × 每个模板 生成文件包,检查关键不变量。
// 运行:node --experimental-strip-types scripts/test-pack.mjs [输出目录]
import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { register } from 'node:module';
import { parse } from 'yaml';

// Node 的类型剥离不会补全省略的 .ts 扩展名(Vite 会),这里注册一个最小的解析钩子
register('data:text/javascript,' + encodeURIComponent(String.raw`
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Vite 的 import.meta.glob 在 node 下不存在:加载 .ts 时把它改写成读目录的等价实现(仅支持 ./*.ts、./en/x-*.ts 与 !排除;目录不存在则返回空)
function globImpl(base, pats) {
	const fs = process.getBuiltinModule('node:fs');
	const path = process.getBuiltinModule('node:path');
	const url = process.getBuiltinModule('node:url');
	pats = [].concat(pats);
	const rx = (p) => new RegExp('^' + p.replace(/^\.\//, '').replace(/[.+^$(){}|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$');
	const root = path.dirname(url.fileURLToPath(base));
	const neg = pats.filter((p) => p.startsWith('!')).map((p) => rx(p.slice(1)));
	return (async () => {
		const out = {};
		for (const p of pats.filter((x) => !x.startsWith('!'))) {
			const rel = p.replace(/^\.\//, '');
			const sub = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
			const dir = path.resolve(root, sub);
			if (!fs.existsSync(dir)) continue;
			for (const f of fs.readdirSync(dir).sort()) {
				const r = (sub ? sub + '/' : '') + f;
				if (!rx(rel).test(r) || neg.some((n) => n.test(r))) continue;
				out['./' + r] = await import(url.pathToFileURL(path.resolve(dir, f)).href);
			}
		}
		return out;
	})();
}
export async function load(url, ctx, next) {
	const r = await next(url, ctx);
	if (!url.endsWith('.ts') || r.source == null) return r;
	const src = String(r.source);
	if (!src.includes('import.meta.glob')) return r;
	return { ...r, source: 'const __glob = ' + globImpl.toString() + ';\n' + src.replace(/import\.meta\.glob(?:<[^(]*?>)?\(/g, 'await __glob(import.meta.url, ') };
}
export async function resolve(spec, ctx, next) {
	if (spec.startsWith('.') && !spec.endsWith('.ts') && !spec.endsWith('.js') && !spec.endsWith('.mjs') && ctx.parentURL) {
		const p = fileURLToPath(new URL(spec + '.ts', ctx.parentURL));
		if (existsSync(p)) return next(spec + '.ts', ctx);
	}
	return next(spec, ctx);
}`));
const { layers, presets } = await import('../src/data/builder.ts');
const { rules } = await import('../src/data/rules.ts');
const { languages } = await import('../src/data/languages.ts');
const { buildPack } = await import('../src/lib/pack.ts');
const { getOptionsBySlug, getLangById } = await import('../src/i18n/data.ts');

// 与 src/data/components/index.ts 相同的合并规则(slots 独占,extensions 追加)
const compDir = 'src/data/components';
const optionsBySlug = {};
const mods0 = [];
for (const f of readdirSync(compDir).filter((x) => x.endsWith('.ts') && !x.startsWith('_') && x !== 'index.ts')) mods0.push(await import(`../${compDir}/${f}`));
for (const m of mods0) for (const s of m.slots ?? []) optionsBySlug[s.slug] = [...s.options];
for (const m of mods0) for (const s of m.extensions ?? []) {
	if (!optionsBySlug[s.slug]) throw new Error('扩展的功能位不存在: ' + s.slug);
	for (const o of s.options) {
		if (optionsBySlug[s.slug].some((x) => x.id === o.id)) throw new Error(`id 重复 ${s.slug}/${o.id}`);
		optionsBySlug[s.slug].push(o);
	}
}

// 接入说明(ext-libs.ts):与 index.ts 相同的合并与校验
let libsApplied = 0;
for (const m of mods0) for (const [key, [ts, rs, go]] of Object.entries(m.integrations ?? {})) {
	const at = key.lastIndexOf('/');
	const o = optionsBySlug[key.slice(0, at)]?.find((x) => x.id === key.slice(at + 1));
	if (!o) throw new Error('接入说明指向不存在的组件: ' + key);
	if (o.lang) throw new Error('语言专属组件不需要补接入说明: ' + key);
	if (ts && !o.ts) o.ts = ts;
	if (rs && !o.rs) o.rs = rs;
	if (go && !o.go) o.go = go;
	libsApplied++;
}

const fm = (slug) => parse(readFileSync(`src/content/docs/${slug}.mdx`, 'utf8').split(/^---$/m)[1]);
// 按语言构造 mods:zh 用原数据;en 的组件取 getOptionsBySlug('en')(词条标题等由 Builder 本地化,此处仍用中文原文)
const optsEn = getOptionsBySlug('en');
const modsFor = (locale) => {
	const m = {};
	for (const l of layers) for (const s of l.slugs) {
		const d = fm(s);
		m[s] = {
			title: d.title, one: d.oneLiner ?? '', without: d.withoutIt ?? '', stage: d.stage ?? '建议',
			impl: Object.fromEntries(languages.map((x) => [x.id, d.impl?.[x.implKey]?.lib ?? ''])),
			rules: rules[s] ?? [], layer: l.key, opts: (locale === 'en' ? optsEn[s] : optionsBySlug[s]) ?? [],
		};
	}
	return m;
};
const modsByLocale = { zh: modsFor('zh'), en: modsFor('en') };
const mods = modsByLocale.zh;
const required = Object.keys(mods).filter((s) => mods[s].stage === '必须');

const FW = 'architecture/backend-framework';
const FE = 'frontend/frontend-framework';

// 与 Builder.astro 的 compatible / defaultOpt / applyTemplate 保持一致
function run(tplKey, lang, { fw, ui, tool = 'claude', locale = 'zh', desc = '' } = {}) {
	const mods = modsByLocale[locale];
	const data = { layers, mods };
	const p = presets.find((x) => x.key === tplKey);
	const state = {};
	const on = new Set(p.base === 'required' ? required : []);
	p.slugs.forEach((s) => on.add(s));
	const fwSel = () => mods[FW].opts.find((o) => o.id === state[FW]?.opt) ?? null;
	const compatible = (o, slug) => {
		if (o.lang && o.lang !== lang) return false;
		const f = fwSel();
		if (o.fw) {
			if (f) { if (!o.fw.includes(f.id)) return false; }
			else if (!o.fw.some((x) => mods[FW].opts.find((y) => y.id === x)?.lang === lang)) return false;
		}
		if (slug === FE) {
			if (f?.ui === 'builtin') return o.group === 'builtin';
			if (o.group === 'builtin') return false;
			if (!state[FW]?.on && o.group === 'ssr') return false;
		}
		return true;
	};
	const optsOf = (s) => mods[s].opts.filter((o) => compatible(o, s));
	const def = (s) => {
		const l = optsOf(s);
		let o = l.find((x) => (x.defaultFor ?? []).includes(tplKey)) ?? l.find((x) => (x.recommendedFor ?? []).includes(tplKey));
		if (!o && (s === FW || l.length === 1)) o = l[0];
		return o?.id ?? null;
	};
	for (const s of [FW, ...Object.keys(mods).filter((k) => k !== FW)]) {
		state[s] = { on: on.has(s), opt: on.has(s) ? def(s) : null };
		if (s === FW && fw) state[s].opt = fw;
		if (s === FE && ui) state[s].opt = ui;
	}
	if (fwSel()?.ui === 'builtin' && state[FE]) { state[FE].on = true; state[FE].opt = state[FE].opt ?? def(FE); }
	const missing = tplKey === 'blog' ? [] : required.filter((s) => !state[s].on);
	return { data, files: buildPack({ data, state, lang, tool, locale, desc, optsOf, missing }), state };
}

let fail = 0;
const check = (cond, msg) => { if (!cond) { console.error('✗', msg); fail++; } };
for (const [slug, opts] of Object.entries(optionsBySlug)) for (const o of opts) {
	if (o.lang || !(o.cs || o.py)) continue;
	for (const l of ['ts', 'rs', 'go']) if (!o[l]) console.warn(`  (提示)${slug}/${o.id} 缺 ${l} 接入说明`);
}
const out = process.argv[2];
const cases = [];
for (const l of languages) for (const t of presets) cases.push([t.key, l.id, {}]);
cases.push(['webapp', 'py', { fw: 'django' }], ['admin', 'ts', { fw: 'nextjs-fullstack' }], ['webapp', 'ts', { fw: 'nuxt-fullstack' }], ['admin', 'rs', {}], ['admin', 'go', {}]);

for (const [tpl, lang, o] of cases) {
	const { files, state } = run(tpl, lang, o);
	const name = `${tpl}-${lang}${o.fw ? '-' + o.fw : ''}${o.ui ? '-' + o.ui : ''}`;
	const by = Object.fromEntries(files.map((f) => [f.path, f]));
	check(!by['AGENTS.md'] && by['CLAUDE.md'], `${name}: claude 模式只应有 CLAUDE.md`);
	by['AGENTS.md'] = by['CLAUDE.md']; // 以下检查不区分规则文件名
	const fwId = state[FW].on ? state[FW].opt : '-';
	console.log(`${name.padEnd(30)} fw=${String(fwId).padEnd(18)} ui=${String(state[FE].opt).padEnd(16)} → ${files.length} 个文件`);
	check(by['AGENTS.md'] && by['bootstrap-prompt.md'], `${name}: 缺核心文件`);
	check(!/undefined|\[object|NaN/.test(files.map((f) => f.text).join('\n')), `${name}: 出现 undefined`);
	for (const f of files.filter((x) => x.kind === 'skill')) check(/^---\nname: [a-z-]+\ndescription: .+\n---\n/.test(f.text), `${name}: ${f.path} frontmatter`);
	if (state[FW].on) {
		const fo = mods[FW].opts.find((x) => x.id === state[FW].opt);
		check(!!fo && fo.lang === lang, `${name}: 后端框架 ${state[FW].opt} 与语言 ${lang} 不匹配`);
		// 所有已选组件必须与语言/框架兼容
		for (const s of Object.keys(mods)) {
			const sel = mods[s].opts.find((x) => x.id === state[s].opt);
			if (state[s].on && sel?.lang) check(sel.lang === lang, `${name}: ${s} 选了 ${sel.id}(${sel.lang}) 与语言 ${lang} 不一致`);
		}
		check(/后端语言与运行时/.test(by['AGENTS.md'].text), `${name}: AGENTS 缺语言`);
		check(/## 语言规范/.test(by['AGENTS.md'].text), `${name}: AGENTS 缺语言规范`);
		check(!!by['.github/workflows/ci.yml'] || state['ops/ci-cd'].opt !== 'github-actions', `${name}: ci`);
	}
	// 界面方式与目录形态一致
	const uiOpt = mods[FE].opts.find((x) => x.id === state[FE].opt);
	const agents = by['AGENTS.md'].text;
	if (uiOpt?.group === 'ssr') check(!/frontend\//.test(agents) && /不单独建前端/.test(agents), `${name}: SSR 不应出现独立前端目录`);
	if (uiOpt?.group === 'spa' && state[FW].on) check(/backend\//.test(agents) && /frontend\//.test(agents), `${name}: SPA 应分 backend/frontend`);
	if (uiOpt?.group === 'builtin') check(/全栈单项目/.test(agents) && !/frontend\//.test(agents), `${name}: 全栈内置应为单项目`);
	if (out) for (const f of files) { const p = join(out, name, f.path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.text); }
}
const s1 = run('shop', 'cs', { tool: 'codex' }).files;
check(!s1.some((f) => f.path === 'CLAUDE.md' || f.path.startsWith('.claude')), 'codex 模式不应含 Claude 文件');
check(!s1.some((f) => f.path.startsWith('.cursor/')), 'codex 模式不应含 Cursor rules');
const sCursor = run('shop', 'cs', { tool: 'cursor' }).files;
check(!sCursor.some((f) => f.path === 'CLAUDE.md' || f.path.startsWith('.claude')), 'cursor 模式不应含 Claude 文件');
check(sCursor.some((f) => f.path.startsWith('.agents/skills/')), 'cursor 模式应含 .agents/skills');
check(sCursor.some((f) => f.path === '.cursor/rules/architecture.mdc'), 'cursor 模式应含 architecture.mdc');
const archMdc = sCursor.find((f) => f.path === '.cursor/rules/architecture.mdc');
check(archMdc && /^---\nalwaysApply: true\n---\n/.test(archMdc.text.replace(/^---\ndescription: .+\n/, '---\n')), 'architecture.mdc 应为 alwaysApply');
check(sCursor.filter((f) => f.path.startsWith('.cursor/rules/') && f.path.endsWith('.mdc')).length >= 2, 'cursor 模式应含多条 .mdc 规则');
const skillMdc = sCursor.find((f) => f.path === '.cursor/rules/definition-of-done.mdc');
check(skillMdc && /alwaysApply: false/.test(skillMdc.text) && /description: /.test(skillMdc.text) && !/^---\nname: /.test(skillMdc.text), 'skill 规则应为 Cursor .mdc frontmatter');

// ───── 英文输出:除用户自由文本(desc)与尚未翻译的数据外,不得出现中日韩字符 ─────
// 做法:收集"允许出现的语料"(英文版语言数据 + 传入的 mods/组件 + desc),英文文件中的每一段汉字都必须来自语料;
// 凡不在语料里的汉字,就是 pack.ts 自己写死的中文。
const DESC = '这是用户写的需求描述';
const CJK = /[぀-ヿ㐀-鿿가-힯]+/g;
let enCases = 0, enResidual = 0;
for (const [tpl, lang, o] of cases) {
	const r = run(tpl, lang, { ...o, locale: 'en', desc: DESC });
	const corpus = JSON.stringify([getLangById('en'), r.data]);
	const zhOut = run(tpl, lang, { ...o, locale: 'zh' }).files;
	const name = `[en] ${tpl}-${lang}${o.fw ? '-' + o.fw : ''}${o.ui ? '-' + o.ui : ''}`;
	enCases++;
	check(r.files.length === zhOut.length && r.files.every((f, i) => f.path === zhOut[i].path), `${name}: 中英文件清单应一致`);
	for (const f of r.files) {
		const all = [f.text, f.note, f.where].join('\n');
		const stray = [...new Set((all.replace(DESC, '').match(CJK) ?? []).filter((x) => !corpus.includes(x)))];
		if (stray.length) { enResidual++; check(false, `${name}: ${f.path} 含 pack.ts 写死的中文: ${stray.join(' / ')}`); }
	}
	check(r.files.find((f) => f.path === 'AGENTS.md' || f.path === 'CLAUDE.md').text.includes(DESC), `${name}: desc 应原样写入`);
	check(!/undefined|\[object|NaN/.test(r.files.map((f) => f.text).join('\n')), `${name}: 出现 undefined`);
	for (const f of r.files.filter((x) => x.kind === 'skill')) check(/^---\nname: [a-z-]+\ndescription: .+\n---\n/.test(f.text), `${name}: ${f.path} frontmatter`);
	check(/## Architecture constraints/.test(r.files.find((f) => f.path === 'AGENTS.md' || f.path === 'CLAUDE.md').text), `${name}: AGENTS 应为英文章节`);
	if (out) for (const f of r.files) { const p = join(out, 'en-' + name.slice(5), f.path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.text); }
}
console.log(`en 断言:${enCases} 组,含 pack.ts 硬编码中文的文件 ${enResidual} 个`);
if (fail) { console.error(`${fail} 项失败`); process.exit(1); }
console.log('pack OK');
