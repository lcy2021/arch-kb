// 项目文件包生成:把用户在架构图里的选择,拼成一套放进仓库的文件。
// 纯函数,不依赖 DOM,便于单独测试(scripts/test-pack.mjs)。语言相关的命令、规范、CI 全部来自 data/languages.ts。
// 双语:所有生成文本用 t('中文', 'English') 就地并排,修改时请同步两边。
//
// 分工:
//  - AGENTS.md          每次对话都会加载:栈、命令、红线(架构约束),保持克制
//  - docs/architecture  选型决策记录(理由 / 代价 / 备选)与实施分期
//  - skills             按需加载的"怎么做"清单(新增接口、数据库迁移、安全审查、完成前检查)
//  - .cursor/rules      仅 Cursor:常驻架构约束 + 按需 skill 的 .mdc 规则
//  - CI / 配置          把能机器检查的约束变成门禁,而不是只靠自觉

import type { LangId } from '../data/languages';
import { getLangById } from '../i18n/data';
import { pick, type Locale } from '../i18n/index';

export type Tool = 'claude' | 'codex' | 'cursor';
/** Codex and Cursor both consume AGENTS.md + .agents/skills; Cursor also gets .cursor/rules. */
const isAgentsTool = (tool: Tool) => tool === 'codex' || tool === 'cursor';
export type Lang = LangId;
type Opt = any;
type Mod = any;

export interface PackCtx {
	data: { layers: { key: string; name: string }[]; mods: Record<string, Mod> };
	state: Record<string, { on: boolean; opt: string | null }>;
	lang: Lang;
	tool: Tool;
	/** 输出语言:所有生成文本按此语言输出 */
	locale: Locale;
	desc: string;
	/** 当前语言/框架下该模块可选的组件(用于列出备选) */
	optsOf: (slug: string) => Opt[];
	/** 必须但未采纳的模块 slug */
	missing: string[];
}

export interface PackFile {
	path: string;
	/** 文件树里的短说明 */
	note: string;
	/** 预览区的使用说明 */
	where: string;
	kind: 'doc' | 'skill' | 'ci' | 'config' | 'prompt';
	text: string;
}

const FW = 'architecture/backend-framework';
const FE = 'frontend/frontend-framework';
const LAYERED = 'architecture/layered-architecture';

// ───────── 基础取值 ─────────
const on = (c: PackCtx, s: string) => !!c.state[s]?.on;
const optOf = (c: PackCtx, s: string): Opt | null => c.data.mods[s]?.opts.find((o: Opt) => o.id === c.state[s]?.opt) ?? null;
const libOf = (c: PackCtx, x: any) => (x?.impl ? x.impl[c.lang] : x?.[c.lang]) || '';
const stackText = (o: Opt) => o.stackPrompt ?? o.name;
const L = (c: PackCtx) => getLangById(c.locale)[c.lang];
const NODE_OF = (c: PackCtx) => getLangById(c.locale).ts; // 独立前端一律按 Node 工程处理
const T = (c: PackCtx) => pick(c.locale);

interface Sel { layer: string; layerName: string; slug: string; m: Mod; opt: Opt | null }
function selected(c: PackCtx): Sel[] {
	const res: Sel[] = [];
	for (const l of c.data.layers) {
		for (const s of Object.keys(c.data.mods)) {
			if (c.data.mods[s].layer !== l.key || !on(c, s)) continue;
			res.push({ layer: l.key, layerName: l.name, slug: s, m: c.data.mods[s], opt: optOf(c, s) });
		}
	}
	return res;
}

// ───────── 仓库形态:后端 / 界面方式 ─────────
type Ui = 'spa' | 'ssr' | 'builtin' | 'none' | null;
interface Shape { be: boolean; ui: Ui; fe: boolean; beDir: string; feDir: string; fwId: string | null }
function shape(c: PackCtx): Shape {
	const be = on(c, FW);
	const fwOpt = be ? optOf(c, FW) : null;
	const uiOpt = on(c, FE) ? optOf(c, FE) : null;
	let ui: Ui = null;
	if (on(c, FE)) ui = fwOpt?.ui === 'builtin' ? 'builtin' : (uiOpt?.group ?? 'spa'); // 尚未决定界面方案时,按独立前端处理
	const fe = ui === 'spa';
	const both = be && fe;
	return { be, ui, fe, beDir: both ? 'backend' : '.', feDir: both ? 'frontend' : '.', fwId: c.state[FW]?.opt ?? null };
}
const inDir = (dir: string, cmd: string) => (dir === '.' ? cmd : `cd ${dir} && ${cmd}`);

// ───────── 命令与门禁 ─────────
interface Gate { name: string; cmd: string; dir: string; fe?: boolean }
function archGateOf(c: PackCtx, sh: Shape) {
	const ag = L(c).archGate;
	if (!sh.be || !ag || !on(c, LAYERED)) return null;
	if (ag.fws && !(sh.fwId && ag.fws.includes(sh.fwId))) return null;
	return ag;
}
function gates(c: PackCtx): Gate[] {
	const sh = shape(c);
	const t = T(c);
	const g: Gate[] = [];
	if (sh.be) {
		const tag = sh.ui === 'builtin' ? t('应用', 'App ') : t('后端', 'Backend ');
		const list = [...L(c).gates];
		const ag = archGateOf(c, sh);
		if (ag) {
			const at = list.findIndex((x) => /测试|构建|\b(test|build)/i.test(x.name));
			list.splice(at < 0 ? list.length : at, 0, ag.gate);
		}
		for (const x of list) g.push({ name: `${tag}${x.name}`, cmd: x.cmd, dir: sh.beDir });
	}
	if (sh.fe) for (const x of NODE_OF(c).gates) g.push({ name: `${t('前端', 'Frontend ')}${x.name}`, cmd: x.cmd, dir: sh.feDir, fe: true });
	return g;
}
function runCmd(c: PackCtx): Gate[] {
	const sh = shape(c);
	const t = T(c);
	const NODE = NODE_OF(c);
	const r: Gate[] = [];
	if (sh.be) {
		const lang = L(c);
		r.push({ name: t('安装依赖', 'Install dependencies'), cmd: lang.install, dir: sh.beDir });
		const run = (sh.fwId && lang.runByFw?.[sh.fwId]) ?? lang.run;
		if (run) r.push({ name: sh.ui === 'builtin' ? t('启动应用', 'Start the app') : t('启动后端', 'Start the backend'), cmd: run, dir: sh.beDir });
	}
	if (sh.fe) {
		r.push({ name: t('安装前端依赖', 'Install frontend dependencies'), cmd: NODE.install, dir: sh.feDir });
		r.push({ name: t('启动前端', 'Start the frontend'), cmd: NODE.run, dir: sh.feDir });
	}
	return r;
}
const fmtCmds = (gs: Gate[]) => gs.map((g) => `${inDir(g.dir, g.cmd)}    # ${g.name}`);

// ───────── 技术栈 ─────────
function stackLines(c: PackCtx): string[] {
	const out: string[] = [];
	const sh = shape(c);
	const t = T(c);
	const col = t(':', ': ');
	const lang = L(c);
	if (sh.be) {
		const ver = lang.versions.items.find((x) => x.id === lang.versions.default) ?? lang.versions.items[0];
		out.push(`- ${t('后端语言与运行时', 'Backend language and runtime')}${col}${ver.prompt.includes(lang.name) ? ver.prompt : `${lang.name}${t(',', ', ')}${ver.prompt}`}`);
		out.push(`- ${t('工具链', 'Toolchain')}${col}${lang.toolchain}`);
	}
	const fw = sh.be ? optOf(c, FW) : null;
	if (fw) out.push(`- ${t('后端框架', 'Backend framework')}${col}${stackText(fw)}`);
	if (sh.ui === 'builtin') out.push(t(`- 界面:由 ${fw?.name ?? '全栈框架'} 内置,不单独建前端项目`, `- UI: built into ${fw?.name ?? 'the full-stack framework'}; do not create a separate frontend project`));
	else if (sh.ui) {
		const ui = optOf(c, FE);
		if (ui) out.push(`- ${t('界面', 'UI')}${col}${stackText(ui)}`);
	}
	if (sh.fe && !(sh.be && c.lang === 'ts')) out.push(`- ${t('前端工具链', 'Frontend toolchain')}${col}${NODE_OF(c).toolchain}`);
	for (const x of selected(c)) {
		if (x.slug === FW || x.slug === FE || !x.opt) continue;
		out.push(`- ${x.m.title}${col}${x.opt.name}`);
	}
	out.push(t('- 依赖版本:除上述已指定外,使用当前最新稳定版,不用已停止维护的版本;偏离需说明理由', '- Dependency versions: unless specified above, use the latest stable release and never an unmaintained one; justify any deviation.'));
	return out;
}

function layoutLines(c: PackCtx): string[] {
	const sh = shape(c);
	const t = T(c);
	const o: string[] = [];
	if (sh.be && sh.fe) o.push(t('- 单仓库:`backend/` 后端,`frontend/` 前端,各自独立依赖与构建。', '- Monorepo: `backend/` is the backend and `frontend/` is the frontend, each with its own dependencies and build.'));
	else if (sh.ui === 'builtin') o.push(t('- 全栈单项目:界面与接口在同一个框架项目内,业务逻辑集中在 services 层,不散落在路由入口。', '- Single full-stack project: UI and API live in one framework project. Keep business logic in the services layer, not in route entry points.'));
	else if (sh.be && sh.ui === 'ssr') o.push(t('- 仓库根目录即后端项目;页面由后端框架服务端渲染,不单独建前端项目。', '- The repository root is the backend project; pages are server-rendered by the backend framework. Do not create a separate frontend project.'));
	else if (sh.be) o.push(t('- 仓库根目录即后端项目,仅提供接口。', '- The repository root is the backend project and only serves APIs.'));
	else if (sh.fe) o.push(t('- 仓库根目录即前端项目。', '- The repository root is the frontend project.'));
	if (sh.be && on(c, LAYERED)) {
		const ly = L(c).layering;
		o.push(`- ${(sh.fwId && ly.byFw?.[sh.fwId]) ?? ly.default}`);
	}
	return o;
}

// ───────── 规则与分期 ─────────
function ruleItems(c: PackCtx, x: Sel): string[] {
	const r = [...(x.m.rules as string[])];
	if (x.opt?.rules) r.push(...(x.opt.rules as string[]).map((t) => (c.locale === 'en' ? `(${x.opt!.name}) ${t}` : `(${x.opt!.name})${t}`)));
	return r;
}
// 键('必须'/'建议'/'规模大了再做')是逻辑判断用的原值,只翻译 title/hint
const stages = (c: PackCtx): { key: string; title: string; hint: string }[] => {
	const t = T(c);
	return [
		{ key: '必须', title: t('P0 · 首版必须具备', 'P0 · Required for the first release'), hint: t('上线前必须完成,缺失会直接带来事故或安全问题。', 'Must be done before launch; missing items directly cause incidents or security problems.') },
		{ key: '建议', title: t('P1 · 首版后尽快补齐', 'P1 · Add soon after the first release'), hint: t('明显提升稳定性与可维护性,P0 稳定后依次实现。', 'Clearly improves stability and maintainability; implement in order once P0 is stable.') },
		{ key: '规模大了再做', title: t('P2 · 达到规模后再做', 'P2 · Defer until you reach scale'), hint: t('有明确触发条件(流量、数据量、团队规模)才实施,不要提前引入。', 'Implement only when a concrete trigger appears (traffic, data volume, team size); do not introduce it early.') },
	];
};
const pickName = (c: PackCtx, x: Sel) => (x.opt ? x.opt.name : x.m.opts.length ? T(c)('组件待定', 'Component TBD') : '');

function codeRules(c: PackCtx): { title: string; rules: string[] }[] {
	const sh = shape(c);
	const out: { title: string; rules: string[] }[] = [];
	if (sh.be) out.push({ title: L(c).name, rules: L(c).rules });
	if (sh.fe && !(sh.be && c.lang === 'ts')) out.push({ title: T(c)('TypeScript(前端)', 'TypeScript (frontend)'), rules: NODE_OF(c).rules });
	return out;
}

// ───────── AGENTS.md ─────────
function skillList(c: PackCtx): { name: string; use: string }[] {
	return skillDefs(c).map((s) => ({ name: s.name, use: s.use }));
}
function buildAgents(c: PackCtx): string {
	const t = T(c);
	const sep = t('、', ', ');
	const sel = selected(c);
	const sh = shape(c);
	const o: string[] = ['# AGENTS.md', '', t('本文件是项目的长期规则,每次改代码前先读。选型理由与实施分期见 docs/architecture.md。', 'This file holds the long-term rules for this project. Read it before every code change. See docs/architecture.md for selection rationale and the phased plan.'), ''];
	o.push(t('## 项目', '## Project'), c.desc || t('待补充', 'To be filled in'), '');
	o.push(t('## 技术栈', '## Tech stack'), ...stackLines(c), '');
	const lay = layoutLines(c);
	const cmds = runCmd(c);
	const gs = gates(c);
	o.push(t('## 仓库结构与命令', '## Repository layout and commands'));
	if (lay.length) o.push(...lay);
	if (cmds.length || gs.length) {
		o.push('', '```bash', ...fmtCmds(cmds), ...fmtCmds(gs), '```');
		o.push(t('以上命令以仓库实际情况为准;若不一致,先修正本节,再继续开发。', 'The commands above must match the actual repository. If they do not, fix this section before continuing development.'));
	} else {
		o.push(t('由 AI 根据仓库实际情况补全安装、启动、测试、构建命令,并保证真实可用。', 'The AI must fill in the install, start, test, and build commands based on the actual repository, and verify that they work.'));
	}
	if (sh.be) {
		const lang = L(c);
		if (on(c, LAYERED) && !archGateOf(c, sh) && lang.archNote) o.push(lang.archNote);
		if (lang.notes) o.push(...lang.notes);
	}
	o.push('');
	const cr = codeRules(c);
	if (cr.length) {
		o.push(t('## 语言规范', '## Language conventions'));
		for (const x of cr) {
			if (cr.length > 1) o.push(`### ${x.title}`);
			for (const r of x.rules) o.push(`- ${r}`);
		}
		o.push('');
	}
	o.push(t('## 架构约束', '## Architecture constraints'), t('已选定模块的硬性规则。违反前先确认,并同步更新 docs/architecture.md。', 'Hard rules for the selected modules. Get confirmation before breaking any of them, and update docs/architecture.md accordingly.'), '');
	let n = 0;
	for (const l of c.data.layers) {
		const items = sel.filter((x) => x.layer === l.key && ruleItems(c, x).length);
		if (!items.length) continue;
		o.push(`### ${l.name}`);
		for (const x of items) for (const r of ruleItems(c, x)) { o.push(`- ${r}`); n++; }
		o.push('');
	}
	if (!n) o.push(t('当前没有选中带约束的模块', 'No selected module carries constraints.'), '');
	const p2 = sel.filter((x) => x.m.stage === '规模大了再做').map((x) => x.m.title);
	o.push(t('## 实施顺序', '## Implementation order'), t('按 docs/architecture.md 的分期推进:P0 全部完成并通过验证后再做 P1。', 'Follow the phases in docs/architecture.md: finish all of P0 and pass verification before starting P1.') + (p2.length ? t(`P2(${p2.join('、')})只有出现明确触发条件才做,不要提前实现。`, ` Do P2 (${p2.join(sep)}) only when a concrete trigger appears; do not implement it early.`) : ''), '');
	const sk = skillList(c);
	if (sk.length) {
		o.push('## Skills', t('遇到对应任务时先读取并照做:', 'When a matching task comes up, read the skill first and follow it:'));
		for (const s of sk) o.push(`- \`${s.name}\`${t(':', ': ')}${s.use}`);
		o.push('');
	}
	o.push(t('## 工作约定', '## Working agreements'),
		t('- 清单之外的新模块、新依赖、新服务,先说明理由并等我同意。', '- For any new module, dependency, or service outside the list, explain why and wait for my approval.'),
		t('- 改变架构选型时,同步更新 docs/architecture.md。', '- When an architecture choice changes, update docs/architecture.md in the same change.'),
		t('- 完成前必须实际运行验证命令并贴出输出;不要写"应该可以"。', '- Before finishing, run the verification commands and paste their real output; never write "it should work".'),
		t('- 不确定就问,不要猜。', '- If unsure, ask; do not guess.'));
	if (c.missing.length) o.push(t(`- 以下通常必须的模块未采纳:${c.missing.map((s) => c.data.mods[s].title).join('、')}。涉及它们时先说明风险。`, `- These normally required modules were not adopted: ${c.missing.map((s) => c.data.mods[s].title).join(sep)}. State the risk before touching anything related to them.`));
	return o.join('\n') + '\n';
}

// ───────── docs/architecture.md ─────────
function buildArch(c: PackCtx): string {
	const t = T(c);
	const col = t(':', ': ');
	const sep = t('、', ', ');
	const sel = selected(c);
	const o: string[] = [t('# 架构说明', '# Architecture'), '', t('选型决策记录。变更选型时必须同步更新本文件。', 'Record of technology-selection decisions. Update this file whenever a selection changes.'), ''];
	o.push(t('## 项目背景', '## Project background'), c.desc || t('待补充', 'To be filled in'), '');
	o.push(t('## 技术栈', '## Tech stack'), ...stackLines(c), '');
	o.push(t('## 实施分期', '## Implementation phases'), '');
	for (const st of stages(c)) {
		const items = sel.filter((x) => (x.m.stage ?? '建议') === st.key);
		if (!items.length) continue;
		o.push(`### ${st.title}`, st.hint);
		for (const x of items) { const p = pickName(c, x); o.push(`- ${x.m.title}${p ? ` · ${p}` : ''}`); }
		o.push('');
	}
	o.push(t('## 架构决策', '## Architecture decisions'), '');
	for (const l of c.data.layers) {
		const items = sel.filter((x) => x.layer === l.key);
		if (!items.length) continue;
		o.push(`### ${l.name}`, '');
		for (const x of items) {
			o.push(`#### ${x.m.title}${x.opt ? ` → ${x.opt.name}` : ''}`);
			if (x.opt) {
				const lib = libOf(c, x.opt);
				o.push(`- ${t('选择理由', 'Why chosen')}${col}${x.opt.bestFor}`);
				if (x.opt.cons?.length) o.push(`- ${t('已知代价(编码时规避)', 'Known trade-offs (avoid them when coding)')}${col}${x.opt.cons.join(t(';', '; '))}`);
				o.push(`- ${t('不适用情形', 'Not suitable when')}${col}${x.opt.avoidWhen}`);
				const alts = c.optsOf(x.slug).filter((a: Opt) => a.id !== x.opt!.id).map((a: Opt) => a.name);
				if (alts.length) o.push(`- ${t('备选', 'Alternatives')}${col}${alts.join(sep)}`);
				if (lib) o.push(`- ${t('接入', 'Integration')}${col}${lib}`);
			} else if (x.m.opts.length) {
				o.push(t('- 待定:动手前由 AI 给出推荐、理由与备选,经确认后把决策写在此处。', '- TBD: before starting, the AI must give a recommendation, reasons, and alternatives; record the confirmed decision here.'));
			} else {
				const lib = libOf(c, x.m);
				o.push(t('- 类型:做法(不是某个产品)', '- Type: practice (not a specific product)'));
				if (lib) o.push(`- ${t('推荐实现', 'Recommended implementation')}${col}${lib}`);
			}
			if (x.m.without) o.push(`- ${t('不做的后果', 'Consequence of skipping')}${col}${x.m.without}`);
			o.push('');
		}
	}
	const gs = gates(c);
	o.push(t('## 验证门禁', '## Verification gates'));
	if (gs.length) for (const g of gs) o.push(`- ${g.name}${col}\`${inDir(g.dir, g.cmd)}\``);
	else o.push(t('- 由 AI 根据仓库实际情况补全。', '- The AI must fill this in based on the actual repository.'));
	o.push('', t('## 目录结构与数据流', '## Directory structure and data flow'), t('由 AI 根据实际代码补全:目录树、一次典型请求的完整路径、各数据的归属与读写方。', 'The AI must fill this in from the actual code: the directory tree, the full path of a typical request, and which component owns, reads, and writes each piece of data.'), '');
	return o.join('\n');
}

// ───────── Skills ─────────
interface SkillDef { name: string; use: string; description: string; build: () => string }
function slugBlock(c: PackCtx, slugs: string[], withPick = true): string[] {
	const t = T(c);
	const o: string[] = [];
	for (const s of slugs) {
		if (!on(c, s)) continue;
		const m = c.data.mods[s];
		const opt = optOf(c, s);
		const x: Sel = { layer: m.layer, layerName: '', slug: s, m, opt };
		const rs = ruleItems(c, x);
		if (!rs.length && !(withPick && opt)) continue;
		const lib = opt ? libOf(c, opt) : '';
		const pickTxt = withPick && opt ? t(`(已选:${opt.name}${lib ? `,${lib}` : ''})`, ` (selected: ${opt.name}${lib ? `, ${lib}` : ''})`) : '';
		o.push(`- **${m.title}**${pickTxt}`);
		for (const r of rs) o.push(`  - ${r}`);
	}
	return o;
}
const fm = (name: string, description: string) => ['---', `name: ${name}`, `description: ${description}`, '---', ''];

function skillDefs(c: PackCtx): SkillDef[] {
	const sh = shape(c);
	const t = T(c);
	const defs: SkillDef[] = [];

	if (sh.be) {
		const fw = optOf(c, FW);
		const desc = t('新增或修改后端 HTTP 接口(路由、处理函数、请求与响应模型)时使用,逐项落实校验、鉴权、错误结构、分页等项目约束。', 'Use when adding or changing a backend HTTP endpoint (route, handler, request and response models); applies the project constraints for validation, authorization, error format, pagination, and more.');
		defs.push({
			name: 'add-endpoint',
			use: t('新增或修改 HTTP 接口时,按清单逐项落实', 'When adding or changing an HTTP endpoint, work through the checklist item by item'),
			description: desc,
			build: () => {
				const o = fm('add-endpoint', desc);
				o.push(t('# 新增接口', '# Add an endpoint'));
				if (fw) o.push('', t(`按 ${stackText(fw)} 的惯用方式组织代码,不要自造结构。`, `Organize the code the idiomatic way for ${stackText(fw)}; do not invent your own structure.`));
				o.push('', t('## 步骤', '## Steps'),
					on(c, LAYERED)
						? t('1. 按分层放置:接口层只解析参数与返回结果,业务写在业务层,数据访问写在数据层(目录见 AGENTS.md)。', '1. Place code by layer: the API layer only parses parameters and returns results, business logic goes in the business layer, and data access goes in the data layer (see AGENTS.md for directories).')
						: t('1. 沿用现有目录与命名,不新建平行结构。', '1. Follow the existing directories and naming; do not create a parallel structure.'),
					t('2. 定义请求/响应模型,并在入口处校验。', '2. Define request and response models and validate at the entry point.'),
					t('3. 落实下方清单中与本接口相关的每一项。', '3. Apply every item in the checklist below that is relevant to this endpoint.'),
					t('4. 写测试:成功路径、校验失败、未登录、无权限、访问他人资源。', '4. Write tests: success path, validation failure, unauthenticated, unauthorized, and accessing another user\'s resource.'),
					t('5. 运行 `definition-of-done` 的全部检查。', '5. Run every check in `definition-of-done`.'), '');
				const items = slugBlock(c, ['api/rest-design', 'api/validation', 'api/error-handling', 'api/idempotency', 'api/pagination', 'api/versioning', 'api/timeouts-retries', 'api/rate-limiting', 'security/authn-authz', 'security/rbac', 'security/web-attacks']);
				o.push(t('## 清单(来自本项目已选模块)', '## Checklist (from the modules selected for this project)'), ...(items.length ? items : [t('- 沿用 AGENTS.md「架构约束」。', '- Follow the "Architecture constraints" section of AGENTS.md.')]), '');
				return o.join('\n');
			},
		});
	}

	if (sh.be && (on(c, 'data/orm') || on(c, 'data/migrations') || on(c, 'data/database-choice'))) {
		const desc = t('修改数据库表结构、索引、约束或做数据订正时使用:生成并审查迁移文件,保证可回滚、不锁表、不丢数据。', 'Use when changing database schema, indexes, or constraints, or when correcting data: generate and review a migration file that is reversible, does not lock tables, and does not lose data.');
		defs.push({
			name: 'db-migration',
			use: t('修改表结构、索引或数据时,走迁移而不是手改', 'When changing schema, indexes, or data, use a migration instead of editing by hand'),
			description: desc,
			build: () => {
				const mig = optOf(c, 'data/migrations');
				const o = fm('db-migration', desc);
				o.push(t('# 数据库迁移', '# Database migration'), '');
				const migTxt = mig ? `${mig.name}${libOf(c, mig) ? t(`(${libOf(c, mig)})`, ` (${libOf(c, mig)})`) : ''}` : t('使用项目已选定的迁移工具', 'use the migration tool already chosen for this project');
				o.push(t(`迁移工具:${migTxt}。禁止手改线上表。`, `Migration tool: ${migTxt}. Never edit production tables by hand.`), '');
				o.push(t('## 步骤', '## Steps'),
					t('1. 先修改模型/表定义,再用迁移工具生成迁移文件,不要手写后忽略模型。', '1. Change the model/table definition first, then generate the migration file with the migration tool; do not hand-write a migration and leave the model out of sync.'),
					t('2. 审查生成的 SQL:是否含删除/重命名列、全表重写、长时间锁表。', '2. Review the generated SQL for dropped or renamed columns, full-table rewrites, and long table locks.'),
					t('3. 破坏性变更拆成多次发布(先加后用、再删旧):新增可空列 → 双写/回填 → 切读 → 删除旧列。', '3. Split destructive changes across multiple releases (add, then use, then remove the old): add a nullable column, dual-write/backfill, switch reads, drop the old column.'),
					t('4. 在测试库上从空库与"上一版本"两种起点各执行一遍迁移。', '4. On a test database, run the migration from both an empty database and the previous version.'),
					t('5. 大表加索引使用不阻塞写入的方式(如 PostgreSQL 的 CONCURRENTLY),并说明预计耗时。', '5. Add indexes on large tables in a way that does not block writes (for example CONCURRENTLY in PostgreSQL), and state the expected duration.'),
					t('6. 迁移文件提交后不再修改;出错用新迁移修复。', '6. Never edit a migration file after it is committed; fix mistakes with a new migration.'), '');
				const items = slugBlock(c, ['data/orm', 'data/migrations', 'data/indexing', 'data/transactions', 'data/connection-pool', 'data/backup-recovery']);
				if (items.length) o.push(t('## 本项目约束', '## Project constraints'), ...items, '');
				return o.join('\n');
			},
		});
	}

	{
		const desc = t('审查改动的安全性:认证与授权、输入校验、注入与越权、密钥与日志泄露、依赖风险。涉及登录、权限、上传、支付或新依赖时使用。', 'Review a change for security: authentication and authorization, input validation, injection and privilege escalation, secret and log leakage, and dependency risk. Use when the change involves login, permissions, uploads, payments, or new dependencies.');
		defs.push({
			name: 'security-review',
			use: t('改动涉及登录、权限、输入、文件、密钥或依赖时,做安全审查', 'When a change touches login, permissions, input, files, secrets, or dependencies, run a security review'),
			description: desc,
			build: () => {
				const o = fm('security-review', desc);
				o.push(t('# 安全审查', '# Security review'), '', t('只做审查并报告,除非被明确要求,不要直接改代码。', 'Review and report only; do not change code unless explicitly asked.'), '');
				o.push(t('## 步骤', '## Steps'), t('1. 读取本次 diff 与相关调用链,不要只看被改动的行。', '1. Read this diff and the related call chains, not just the changed lines.'), t('2. 逐项核对下方清单,每项给出"通过 / 不适用 / 问题"。', '2. Check each item below and mark it "pass", "not applicable", or "issue".'), t('3. 按严重度(高/中/低)列出问题:位置、触发方式、修复建议。', '3. List issues by severity (high/medium/low) with location, how it is triggered, and a suggested fix.'), '');
				o.push(t('## 通用检查', '## General checks'),
					t('- 每个新接口是否默认需要登录;公开接口是否显式白名单。', '- Does every new endpoint require login by default, and are public endpoints explicitly allowlisted?'),
					t('- 访问资源时是否校验归属,而不是只凭客户端传来的 ID(越权)。', '- Is resource ownership verified on access, rather than trusting only an ID sent by the client (privilege escalation)?'),
					t('- 所有外部输入是否校验;是否存在字符串拼接 SQL、命令或路径。', '- Is all external input validated, and is any SQL, command, or path built by string concatenation?'),
					t('- 日志、错误信息、响应中是否出现密码、令牌、密钥或个人敏感信息。', '- Do logs, error messages, or responses expose passwords, tokens, keys, or personal sensitive data?'),
					t('- 新增依赖是否必要、是否在维护、是否有已知漏洞。', '- Is each new dependency necessary, maintained, and free of known vulnerabilities?'), '');
				const items = slugBlock(c, ['security/authn-authz', 'security/password-hashing', 'security/jwt-session', 'security/oauth-sso', 'security/rbac', 'security/web-attacks', 'security/secrets-management', 'security/audit-log', 'security/https-tls', 'api/validation', 'api/rate-limiting', 'middleware/object-storage']);
				if (items.length) o.push(t('## 本项目约束', '## Project constraints'), ...items, '');
				return o.join('\n');
			},
		});
	}

	{
		const desc = t('在宣布任务完成、提交代码或创建 PR 之前使用。逐项运行验证命令并核对本项目的架构约束,如实汇报结果。', 'Use before declaring a task done, committing code, or creating a PR. Run each verification command, check the project architecture constraints, and report the results honestly.');
		defs.push({
			name: 'definition-of-done',
			use: t('宣布完成、提交或开 PR 之前的最后检查', 'Final check before declaring work done, committing, or opening a PR'),
			description: desc,
			build: () => {
				const col = t(':', ': ');
				const o = fm('definition-of-done', desc);
				o.push(t('# 完成前检查', '# Definition of done'), '');
				o.push(t('## 1. 运行验证(必须实际执行,贴出输出)', '## 1. Run verification (must actually execute; paste the output)'));
				const gs = gates(c);
				if (gs.length) for (const g of gs) o.push(`- \`${inDir(g.dir, g.cmd)}\`${col}${g.name}`);
				else o.push(t('- 运行项目的测试与构建命令(见 AGENTS.md)。', '- Run the project test and build commands (see AGENTS.md).'));
				o.push('', t('## 2. 核对约束', '## 2. Check constraints'),
					t('- 本次改动涉及的模块,逐条对照 AGENTS.md「架构约束」与「语言规范」。', '- For each module touched by this change, check every rule in the "Architecture constraints" and "Language conventions" sections of AGENTS.md.'),
					t('- 是否新增了清单之外的依赖、服务或模块?有则停下来请示。', '- Did you add any dependency, service, or module outside the list? If so, stop and ask first.'),
					t('- 选型发生变化时,docs/architecture.md 已同步更新。', '- If a technology choice changed, docs/architecture.md has been updated.'),
					t('- 新增配置项已写入 `.env.example`,且没有提交任何真实密钥。', '- New configuration keys are added to `.env.example`, and no real secret is committed.'), '',
					t('## 3. 汇报', '## 3. Report'),
					t('- 改了什么、验证命令的真实输出、未完成或有风险的地方。', '- State what changed, the real output of the verification commands, and anything unfinished or risky.'),
					t('- 没有运行的检查要明说原因,不要用"应该可以"代替。', '- Explain why any check was not run; never substitute "it should work".'), '');
				return o.join('\n');
			},
		});
	}
	return defs;
}

// ───────── Cursor project rules (.mdc) ─────────
function mdcFm(fields: { description?: string; alwaysApply: boolean }): string[] {
	const o = ['---'];
	if (fields.description) o.push(`description: ${JSON.stringify(fields.description)}`);
	o.push(`alwaysApply: ${fields.alwaysApply}`, '---', '');
	return o;
}
/** Strip Agent Skills YAML frontmatter so the body can be wrapped as a Cursor .mdc rule. */
function skillBody(text: string): string {
	return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '');
}
function buildCursorRules(c: PackCtx): PackFile[] {
	const t = T(c);
	const sep = t('、', ', ');
	const sel = selected(c);
	const files: PackFile[] = [];
	const where = t('放在 .cursor/rules/。Cursor 按 alwaysApply / description 自动纳入对话。', 'Place in .cursor/rules/. Cursor includes them in chat based on alwaysApply / description.');

	const arch: string[] = [
		...mdcFm({
			description: t('项目架构硬性约束、语言规范与工作约定,每次对话都适用', 'Hard architecture constraints, language conventions, and working agreements for this project; apply to every chat'),
			alwaysApply: true,
		}),
		t('# 架构约束', '# Architecture constraints'),
		t('技术栈与命令以根目录 AGENTS.md 为准;选型理由与分期见 docs/architecture.md。违反下列硬性规则前先确认,并同步更新 docs/architecture.md。', 'Tech stack and commands follow AGENTS.md in the repository root; selection rationale and phases are in docs/architecture.md. Get confirmation before breaking any hard rule below, and update docs/architecture.md accordingly.'),
		'',
	];
	const cr = codeRules(c);
	if (cr.length) {
		arch.push(t('## 语言规范', '## Language conventions'));
		for (const x of cr) {
			if (cr.length > 1) arch.push(`### ${x.title}`);
			for (const r of x.rules) arch.push(`- ${r}`);
		}
		arch.push('');
	}
	let n = 0;
	for (const l of c.data.layers) {
		const items = sel.filter((x) => x.layer === l.key && ruleItems(c, x).length);
		if (!items.length) continue;
		arch.push(`### ${l.name}`);
		for (const x of items) for (const r of ruleItems(c, x)) { arch.push(`- ${r}`); n++; }
		arch.push('');
	}
	if (!n) arch.push(t('当前没有选中带约束的模块', 'No selected module carries constraints.'), '');
	arch.push(t('## 工作约定', '## Working agreements'),
		t('- 清单之外的新模块、新依赖、新服务,先说明理由并等我同意。', '- For any new module, dependency, or service outside the list, explain why and wait for my approval.'),
		t('- 改变架构选型时,同步更新 docs/architecture.md。', '- When an architecture choice changes, update docs/architecture.md in the same change.'),
		t('- 完成前必须实际运行验证命令并贴出输出;不要写"应该可以"。', '- Before finishing, run the verification commands and paste their real output; never write "it should work".'),
		t('- 不确定就问,不要猜。', '- If unsure, ask; do not guess.'));
	if (c.missing.length) arch.push(t(`- 以下通常必须的模块未采纳:${c.missing.map((s) => c.data.mods[s].title).join('、')}。涉及它们时先说明风险。`, `- These normally required modules were not adopted: ${c.missing.map((s) => c.data.mods[s].title).join(sep)}. State the risk before touching anything related to them.`));
	arch.push('');
	files.push({
		path: '.cursor/rules/architecture.mdc',
		kind: 'doc',
		note: t('常驻:架构红线与工作约定', 'Always on: architecture hard limits and working agreements'),
		where,
		text: arch.join('\n'),
	});

	for (const s of skillDefs(c)) {
		files.push({
			path: `.cursor/rules/${s.name}.mdc`,
			kind: 'doc',
			note: s.use,
			where,
			text: [...mdcFm({ description: s.description, alwaysApply: false }), skillBody(s.build())].join('\n').replace(/\n+$/, '\n'),
		});
	}
	return files;
}

// ───────── CI 与配置文件 ─────────
function buildCi(c: PackCtx): string {
	const sh = shape(c);
	const t = T(c);
	const o: string[] = [t('# 由 AI 工程底座生成的 CI 骨架。action 与工具版本请按需更新,命令以 AGENTS.md 为准。', '# CI skeleton generated by the AI engineering foundation. Update action and tool versions as needed; AGENTS.md is the source of truth for commands.'), 'name: ci', 'on:', '  push:', '    branches: [main]', '  pull_request:', '', 'jobs:'];
	const job = (name: string, lang: ReturnType<typeof NODE_OF>, dir: string, gs: Gate[]) => {
		const step = (cmd: string) => (dir === '.' ? [`      - run: ${cmd}`] : [`      - run: ${cmd}`, `        working-directory: ${dir}`]);
		o.push(`  ${name}:`, '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', ...lang.ci.setup, ...(lang.ci.extra ?? []));
		if (lang.ci.install) o.push(...step(lang.ci.install));
		for (const g of gs) o.push(...step(g.cmd));
		o.push('');
	};
	if (sh.be) job('backend', L(c), sh.beDir, gates(c).filter((g) => !g.fe));
	if (sh.fe) job('frontend', NODE_OF(c), sh.feDir, gates(c).filter((g) => g.fe));
	o.push('  secrets:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '        with:', '          fetch-depth: 0', '      - uses: gitleaks/gitleaks-action@v2', '        env:', '          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}', '');
	return o.join('\n');
}

const DB_URL: Record<string, string> = {
	postgresql: 'postgresql://app:change-me@localhost:5432/app',
	mysql: 'mysql://app:change-me@localhost:3306/app',
	sqlserver: 'Server=localhost,1433;Database=app;User Id=app;Password=change-me;TrustServerCertificate=true',
	sqlite: 'sqlite:///./app.db',
	mongodb: 'mongodb://app:change-me@localhost:27017/app',
};
function buildEnv(c: PackCtx): string {
	const t = T(c);
	const o: string[] = [t('# 复制为 .env 后填写真实值。本文件只放变量名与占位值,不得出现真实密钥。', '# Copy to .env and fill in real values. This file holds variable names and placeholder values only; never put real secrets here.'), 'APP_ENV=development'];
	if (on(c, 'data/database-choice')) o.push(`DATABASE_URL=${DB_URL[c.state['data/database-choice'].opt ?? ''] ?? ''}`);
	if (on(c, 'middleware/redis') || on(c, 'performance/caching')) o.push('REDIS_URL=redis://localhost:6379/0');
	if (on(c, 'middleware/object-storage')) o.push('OBJECT_STORAGE_ENDPOINT=', 'OBJECT_STORAGE_BUCKET=', 'OBJECT_STORAGE_ACCESS_KEY=', 'OBJECT_STORAGE_SECRET_KEY=');
	if (on(c, 'ops/error-tracking')) o.push('ERROR_TRACKING_DSN=');
	if (on(c, 'security/jwt-session')) o.push('APP_SECRET_KEY=change-me');
	return o.join('\n') + '\n';
}

// ───────── 启动提示词 ─────────
function buildBootstrap(c: PackCtx): string {
	const t = T(c);
	const o: string[] = [
		t('你是一名资深软件工程师,请按这套约束为我搭建或整改项目。', 'You are a senior software engineer. Build or retrofit my project according to this set of constraints.'),
		'',
		c.tool === 'cursor'
			? t('先阅读根目录的 AGENTS.md、docs/architecture.md、.cursor/rules/ 下的规则,以及 .agents/skills 目录下的各项 skill。缺少任何一个,先告诉我,不要自行发挥。', 'First read AGENTS.md and docs/architecture.md in the repository root, the rules under .cursor/rules/, and every skill in .agents/skills. If any of them is missing, tell me before doing anything else; do not improvise.')
			: t('先阅读根目录的 AGENTS.md、docs/architecture.md,以及 skills 目录下的各项 skill。缺少任何一个,先告诉我,不要自行发挥。', 'First read AGENTS.md and docs/architecture.md in the repository root, plus every skill in the skills directories. If any of them is missing, tell me before doing anything else; do not improvise.'),
		'',
		t('# 项目', '# Project'), c.desc || t('请先向我确认业务需求', 'Ask me to confirm the business requirements first'), '',
		t('# 工作方式', '# How to work'),
		t('先判断仓库状态:', 'First determine the state of the repository:'),
		t('- 空仓库:先输出方案(目录结构、数据流、P0 范围,以及你对"待定"项的推荐、理由与备选),等我确认后再写代码。', '- Empty repository: first present a plan (directory structure, data flow, P0 scope, and your recommendations, reasons, and alternatives for every "TBD" item), then wait for my confirmation before writing code.'),
		t('- 已有代码:先盘点现状(技术栈、目录、测试与 CI、已有约束),对照 docs/architecture.md 输出差距报告,按风险排序提出整改计划,等我确认后分批改,不要推倒重写,不要一次改动过大。', '- Existing code: first take stock of the current state (tech stack, directories, tests and CI, existing constraints), compare it with docs/architecture.md and report the gaps, propose a remediation plan ordered by risk, and wait for my confirmation before changing anything in batches. Do not rewrite from scratch and do not make oversized changes.'),
		'',
		t('确认后:', 'After I confirm:'),
		t('1. 按 docs/architecture.md 的分期实施:先 P0,再 P1;P2 不要提前做。', '1. Implement in the phases from docs/architecture.md: P0 first, then P1; do not start P2 early.'),
		t('2. 补齐目录骨架、依赖与配置、`.env.example`、可运行的 CI(已有则核对并合并,不要覆盖现有内容)、各已选模块的最小可运行接入。', '2. Complete the directory skeleton, dependencies and configuration, `.env.example`, a working CI (if one exists, check it and merge rather than overwrite), and a minimal working integration for each selected module.'),
		t('3. 补全 AGENTS.md 的命令(以实际为准)与 docs/architecture.md 的"目录结构与数据流"。', '3. Complete the commands in AGENTS.md (matching reality) and the "Directory structure and data flow" section of docs/architecture.md.'),
		t('4. 每一批改动完成前按 definition-of-done 执行全部检查,并贴出真实输出。', '4. Before finishing each batch of changes, run every check in definition-of-done and paste the real output.'),
		t('5. 清单之外的模块只指出并说明理由,不要擅自实现;不确定先问我。', '5. For modules outside the list, only point them out and explain why; do not implement them on your own. If unsure, ask me first.'),
	];
	if (c.missing.length) o.push('', t(`注意:这些通常必须的模块我没有选:${c.missing.map((s) => c.data.mods[s].title).join('、')}。请说明不做的风险。`, `Note: I did not select these normally required modules: ${c.missing.map((s) => c.data.mods[s].title).join(', ')}. Explain the risk of skipping them.`));
	return o.join('\n') + '\n';
}

// ───────── 入口 ─────────
export function buildPack(c: PackCtx): PackFile[] {
	const sh = shape(c);
	const t = T(c);
	const files: PackFile[] = [];
	const pre = (d: string) => (d === '.' ? '' : d + '/');
	files.push({ path: 'AGENTS.md', kind: 'doc', note: t('长期规则:栈、命令、红线', 'Long-term rules: stack, commands, hard limits'), where: t('放在项目根目录。Codex、Cursor 等工具会自动读取。', 'Place in the project root. Tools such as Codex and Cursor read it automatically.'), text: buildAgents(c) });
	if (!isAgentsTool(c.tool)) files.push({ path: 'CLAUDE.md', kind: 'doc', note: t('Claude Code 入口', 'Claude Code entry point'), where: t('Claude Code 读取 CLAUDE.md,这里引用 AGENTS.md,避免两份规则不一致。', 'Claude Code reads CLAUDE.md; it references AGENTS.md here so the two never drift apart.'), text: '@AGENTS.md\n' });
	files.push({ path: 'docs/architecture.md', kind: 'doc', note: t('选型决策与实施分期', 'Selection decisions and phased plan'), where: t('放在项目的 docs/ 目录下。选型变化时必须同步更新。', 'Place in the docs/ directory of the project. Update it whenever a selection changes.'), text: buildArch(c) });

	const dirs = isAgentsTool(c.tool) ? ['.agents/skills'] : ['.claude/skills'];
	for (const d of dirs) {
		for (const s of skillDefs(c)) {
			files.push({ path: `${d}/${s.name}/SKILL.md`, kind: 'skill', note: s.use, where: t(`放在 ${d}/${s.name}/。仅在任务相关时加载,不占用常驻上下文。`, `Place in ${d}/${s.name}/. Loaded only when the task is relevant, so it does not use permanent context.`), text: s.build() });
		}
	}
	if (c.tool === 'cursor') files.push(...buildCursorRules(c));

	const ci = c.state['ops/ci-cd'];
	// 用户明确选了其他 CI 工具才不生成;没选 CI 模块时也给出骨架,门禁不应该是可选项
	if ((sh.be || sh.fe) && (!ci?.on || ci.opt === null || ci.opt === 'github-actions')) {
		files.push({ path: '.github/workflows/ci.yml', kind: 'ci', note: t('CI:lint、类型、测试、构建、依赖与密钥扫描', 'CI: lint, types, tests, build, dependency and secret scanning'), where: t('放在 .github/workflows/。让约束由机器检查,而不只靠 AI 自觉。', 'Place in .github/workflows/. Lets machines enforce the constraints instead of relying on the AI to comply.'), text: buildCi(c) });
	}
	const ag = archGateOf(c, sh);
	if (ag?.file) {
		files.push({ path: `${pre(sh.beDir)}${ag.file.path}`, kind: 'config', note: t('分层依赖的自动检查', 'Automated layering dependency check'), where: t('需要先安装对应工具(见 AGENTS.md 命令);包名约定为 app,不同请调整。', 'Install the matching tool first (see the commands in AGENTS.md); the package name is assumed to be app, so adjust it if yours differs.'), text: ag.file.text });
	}
	if (sh.be || on(c, 'data/database-choice')) {
		files.push({ path: `${pre(sh.beDir)}.env.example`, kind: 'config', note: t('环境变量清单(无真实值)', 'Environment variable list (no real values)'), where: t('提交到仓库;真实值只放 .env(已被 .gitignore 忽略)。', 'Commit to the repository; keep real values only in .env (ignored by .gitignore).'), text: buildEnv(c) });
	}
	files.push({ path: 'bootstrap-prompt.md', kind: 'prompt', note: t('粘贴给 AI 的启动提示词', 'Starter prompt to paste to the AI'), where: t('不需要放进项目:把上面的文件放好后,把这段粘贴给 AI 开始工作。', 'Does not go into the project: after placing the files above, paste this to the AI to start the work.'), text: buildBootstrap(c) });
	return files;
}
