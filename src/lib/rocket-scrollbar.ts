/**
 * 火箭滚动条(全站通用)。
 *
 * - 滑块本体:用 ::-webkit-scrollbar-thumb 的多层 background(内联 SVG)原生绘制成火箭,
 *   所以位置、拖动、被父容器裁切都由浏览器负责,不会错位。
 * - 方向:脚本只切换 .rk-down / .rk-left 等 class,让箭头朝运动方向。
 * - 尾焰:全局只有一个 .rk-fx 元素,滚动哪个容器就挪到哪个容器的滑块尾部。
 *
 * 用法:initRocketScrollbars() —— 自动给页面里所有 overflow:auto/scroll 的元素启用(含之后动态插入的)。
 * 不想启用的元素加 data-no-rocket;只想手动控制可用 attachRocket(el)。
 * 仅 Chromium / Safari 生效(依赖 ::-webkit-scrollbar);Firefox 保持原生滚动条。
 */

export interface RocketOptions {
	/** 尾焰熄灭前保持的时间(ms) */
	hold?: number;
	/** 尾焰最大长度(px) */
	flameLength?: number;
	/** 用大号火箭的容器(CSS 选择器);其余可滚动元素用小号。默认只有主内容区 */
	largeSelector?: string;
}

type Axis = 'y' | 'x';

// 图形按 16 单位宽绘制,各档位输出时乘各自的倍数
const W_U = 16; // 规范坐标系(单位):宽
const CAP_U = 16; // 箭头部分长
const TAIL_U = 20; // 尾翼部分长
const STYLE_ID = 'rocket-scrollbar-style';

/** 一档尺寸:大号用于主内容区,小号用于侧边栏、代码块等次要滚动区 */
interface Tier {
	s: number; // 倍数
	T: number; // 滚动条厚度(px)
	CAP: number;
	TAIL: number;
	min: number; // 滑块最小长度(同时写进 CSS,保证脚本估算与浏览器一致)
	fw: number; // 尾焰宽度
	flame: number; // 尾焰最长
	sel: string; // CSS 选择器前缀
}
const mkTier = (s: number, o: Pick<Tier, 'min' | 'fw' | 'flame' | 'sel'>): Tier => ({ s, T: W_U * s, CAP: CAP_U * s, TAIL: TAIL_U * s, ...o });
const LG = mkTier(1.25, { min: 64, fw: 11, flame: 72, sel: '.rk:not(.rk-sm)' });
const SM = mkTier(0.75, { min: 44, fw: 8, flame: 48, sel: '.rk.rk-sm' });
const tierOf = (el: HTMLElement) => (el.classList.contains('rk-sm') ? SM : LG);

const defaults: Required<RocketOptions> = { hold: 160, flameLength: 72, largeSelector: '.main-frame' };

// ---------- SVG 绘制(规范朝向:竖直、箭头朝上) ----------

const GRAD =
	'<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#7aa2ff"/><stop offset=".45" stop-color="#eaf3ff"/><stop offset="1" stop-color="#7aa2ff"/></linearGradient></defs>';
const CAP_ART =
	'<path d="M3 16V9C3 4.5 5.5 1.5 8 0C10.5 1.5 13 4.5 13 9V16Z" fill="url(#g)"/>' +
	'<circle cx="8" cy="10" r="2.2" fill="#22d3ee" stroke="#0b1230" stroke-width="1"/>';
const TAIL_ART =
	'<rect x="3" y="0" width="10" height="15" fill="url(#g)"/>' +
	'<path d="M3 3L0 17V20L3 16Z" fill="#8b5cf6"/><path d="M13 3L16 17V20L13 16Z" fill="#8b5cf6"/>' +
	'<rect x="5" y="15" width="6" height="4" rx="1" fill="#55648f"/>';

/** 把规范朝向的图形(w×h)旋转 rot 度,并包成 data URI。rot=±90 时输出尺寸为 h×w。 */
function art(inner: string, w: number, h: number, rot: 0 | 180 | 90 | -90, S: number): string {
	const swap = rot === 90 || rot === -90;
	const W = swap ? h : w;
	const H = swap ? w : h;
	const tf =
		rot === 0 ? '' : rot === 180 ? `rotate(180 ${w / 2} ${h / 2})` : rot === 90 ? `translate(${h} 0) rotate(90)` : `translate(0 ${w}) rotate(-90)`;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}">${GRAD}<g transform="${tf}">${inner}</g></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** 机身渐变;两侧留出 4 单位给尾翼 */
const body = (angle: string, S: number) => {
	const m = `${Math.round(4 * S)}px`;
	return `linear-gradient(${angle}, transparent ${m}, #7aa2ff ${m}, #eaf3ff 50%, #7aa2ff calc(100% - ${m}), transparent calc(100% - ${m}))`;
};

/** 一种朝向下的 background 多层写法 */
function thumbBackground(axis: Axis, flip: boolean, tier: Tier): string {
	const { s, T, CAP, TAIL } = tier;
	const layers: string[] = [];
	const mid = (CAP + TAIL) / 2;
	if (axis === 'y') {
		// 默认箭头朝上;flip = 箭头朝下
		const capRot = flip ? 180 : 0;
		const capImg = art(CAP_ART, W_U, CAP_U, capRot, s);
		const tailImg = art(TAIL_ART, W_U, TAIL_U, capRot, s);
		layers.push(`${capImg} ${flip ? 'bottom' : 'top'} / ${T}px ${CAP}px no-repeat`);
		layers.push(`${tailImg} ${flip ? 'top' : 'bottom'} / ${T}px ${TAIL}px no-repeat`);
		layers.push(`${body('90deg', s)} 0 ${flip ? TAIL / 2 : CAP / 2}px / 100% calc(100% - ${mid}px) no-repeat`);
	} else {
		// 默认箭头朝右;flip = 箭头朝左
		const rot = flip ? -90 : 90;
		const capImg = art(CAP_ART, W_U, CAP_U, rot, s);
		const tailImg = art(TAIL_ART, W_U, TAIL_U, rot, s);
		layers.push(`${capImg} ${flip ? 'left' : 'right'} / ${CAP}px ${T}px no-repeat`);
		layers.push(`${tailImg} ${flip ? 'right' : 'left'} / ${TAIL}px ${T}px no-repeat`);
		layers.push(`${body('180deg', s)} ${flip ? TAIL / 2 : CAP / 2}px 0 / calc(100% - ${mid}px) 100% no-repeat`);
	}
	return layers.join(', ');
}

function buildCss(): string {
	const rules: string[] = [
		'.rk { scrollbar-width: auto !important; scrollbar-color: auto !important; }',
		'.rk::-webkit-scrollbar-corner { background: transparent; }',
		'.rk::-webkit-scrollbar-track:vertical { background: linear-gradient(rgba(120,160,255,.2), rgba(120,160,255,.2)) center / 1px 100% no-repeat; }',
		'.rk::-webkit-scrollbar-track:horizontal { background: linear-gradient(rgba(120,160,255,.2), rgba(120,160,255,.2)) center / 100% 1px no-repeat; }',
		'.rk::-webkit-scrollbar-thumb { border: 0; border-radius: 0; background-color: transparent; background-origin: border-box; background-clip: border-box; }',
	];
	for (const tier of [LG, SM]) {
		const th = `${tier.sel}::-webkit-scrollbar-thumb`;
		rules.push(
			`${tier.sel}::-webkit-scrollbar { width: ${tier.T}px; height: ${tier.T}px; }`,
			`${th}:vertical { min-height: ${tier.min}px; }`,
			`${th}:horizontal { min-width: ${tier.min}px; }`,
		);
		for (const axis of ['y', 'x'] as const) {
			const ps = axis === 'y' ? ':vertical' : ':horizontal';
			const flipCls = axis === 'y' ? '.rk-down' : '.rk-left';
			for (const flip of [false, true]) {
				const sel = `${tier.sel}${flip ? flipCls : ''}::-webkit-scrollbar-thumb${ps}`;
				rules.push(`${sel} { background: ${thumbBackground(axis, flip, tier)}; }`);
			}
		}
	}
	// 尾焰:.rk-fx 负责定位/旋转(JS 写 transform、宽、高),.rk-fx-in 负责点燃/熄灭与闪烁
	rules.push(
		`.rk-fx { position: fixed; left: 0; top: 0; width: ${LG.fw}px; height: ${LG.flame}px; pointer-events: none; transform-origin: 50% 0; z-index: calc(var(--sl-z-index-navbar, 5) - 1); visibility: hidden; }`,
		'.rk-fx.on { visibility: visible; }',
		'.rk-fx-in { position: absolute; inset: 0; transform-origin: 50% 0; transform: scaleY(0); opacity: 0; transition: transform .5s ease-out, opacity .5s ease-out; }',
		'.rk-fx-in::before, .rk-fx-in::after { content: ""; position: absolute; top: 0; border-radius: 15% 15% 50% 50% / 8% 8% 100% 100%; }',
		'.rk-fx-in::before { left: 0; width: 100%; height: 100%; background: linear-gradient(to bottom, #ffb347, #ff5a1f 45%, rgba(255,60,0,.35) 78%, rgba(255,60,0,0)); }',
		'.rk-fx-in::after { left: 24%; width: 52%; height: 58%; background: linear-gradient(to bottom, #fff, #ffe38a 60%, rgba(255,227,138,0)); }',
		'.rk-fx.fire .rk-fx-in { transform: scaleY(1); opacity: 1; transition: transform .18s ease-out, opacity .12s ease-out; animation: rk-flame .09s ease-in-out infinite alternate; }',
		'@keyframes rk-flame { from { transform: scaleY(.86) scaleX(.92); } to { transform: scaleY(1.08) scaleX(1.06); } }',
	);
	return rules.join('\n');
}

// ---------- 运行时 ----------

const cfg = { ...defaults };
let ready = false;
let fx: HTMLElement | null = null;
let fxTimer = 0;
const attached = new Set<HTMLElement>();
const lastPos = new WeakMap<HTMLElement, { t: number; l: number }>();

const supported = () => typeof CSS !== 'undefined' && CSS.supports('selector(::-webkit-scrollbar)');

/** 估算原生滑块的几何:滚动条厚度、滑块长度、滑块起点(相对容器可视区) */
function geometry(el: HTMLElement, axis: Axis) {
	const tier = tierOf(el);
	const track = axis === 'y' ? el.clientHeight : el.clientWidth;
	const total = axis === 'y' ? el.scrollHeight : el.scrollWidth;
	const range = total - track;
	if (range <= 0 || track <= 0) return null;
	const len = Math.max(tier.min, (track * track) / total);
	const pos = ((axis === 'y' ? el.scrollTop : el.scrollLeft) / range) * (track - len);
	const thick = axis === 'y' ? el.offsetWidth - el.clientWidth - el.clientLeft * 2 : el.offsetHeight - el.clientHeight - el.clientTop * 2;
	if (thick <= 0) return null; // 叠加式(overlay)滚动条,没有实体
	return { track, len, pos, thick };
}

function ignite(el: HTMLElement, axis: Axis, forward: boolean) {
	if (!fx) return;
	const g = geometry(el, axis);
	if (!g) return;
	const rect = el.getBoundingClientRect();
	// forward:向下/向右滚动,火箭朝前,尾焰在滑块的上端/左端向后喷
	const tailPos = forward ? g.pos : g.pos + g.len;
	const room = forward ? g.pos : g.track - g.pos - g.len;
	const tier = tierOf(el);
	const length = Math.min(Math.min(cfg.flameLength, tier.flame), room + 6);
	if (length < 10) { fx.classList.remove('fire'); return; }
	let x: number;
	let y: number;
	let rot: number;
	if (axis === 'y') {
		x = rect.left + el.clientLeft + el.clientWidth + g.thick / 2;
		y = rect.top + el.clientTop + tailPos;
		rot = forward ? 180 : 0;
	} else {
		x = rect.left + el.clientLeft + tailPos;
		y = rect.top + el.clientTop + el.clientHeight + g.thick / 2;
		rot = forward ? 90 : -90;
	}
	fx.style.height = length + 'px';
	fx.style.width = tier.fw + 'px';
	fx.style.transform = `translate(${x - tier.fw / 2}px, ${y}px) rotate(${rot}deg)`;
	fx.classList.add('on', 'fire');
	clearTimeout(fxTimer);
	fxTimer = window.setTimeout(() => {
		fx?.classList.remove('fire');
		fxTimer = window.setTimeout(() => fx?.classList.remove('on'), 650);
	}, cfg.hold);
}

function onScroll(e: Event) {
	const el = e.target;
	if (!(el instanceof HTMLElement) || !el.classList.contains('rk')) return;
	const prev = lastPos.get(el) ?? { t: el.scrollTop, l: el.scrollLeft };
	const dy = el.scrollTop - prev.t;
	const dx = el.scrollLeft - prev.l;
	lastPos.set(el, { t: el.scrollTop, l: el.scrollLeft });
	if (dy) {
		el.classList.toggle('rk-down', dy > 0);
		ignite(el, 'y', dy > 0);
	} else if (dx) {
		el.classList.toggle('rk-left', dx < 0);
		ignite(el, 'x', dx > 0);
	}
}

/** 手动给某个元素启用火箭滚动条(通常不需要,initRocketScrollbars 会自动处理) */
export function attachRocket(el: HTMLElement): boolean {
	if (!ready || attached.has(el)) return false;
	if (el === document.documentElement || el === document.body || el.hasAttribute('data-no-rocket')) return false;
	const cs = getComputedStyle(el);
	const scrollable = (v: string) => v === 'auto' || v === 'scroll' || v === 'overlay';
	if (!scrollable(cs.overflowX) && !scrollable(cs.overflowY)) return false;
	// 作者明确隐藏了滚动条的(如横向标签栏、右侧目录)不处理
	if (cs.scrollbarWidth === 'none' || getComputedStyle(el, '::-webkit-scrollbar').display === 'none') return false;
	el.classList.add('rk');
	if (!el.matches(cfg.largeSelector)) el.classList.add('rk-sm');
	attached.add(el);
	return true;
}

function scan(root: ParentNode) {
	if (root instanceof HTMLElement) attachRocket(root);
	root.querySelectorAll<HTMLElement>('*').forEach((el) => attachRocket(el));
}

/** 全站启用。可重复调用,只会初始化一次。 */
export function initRocketScrollbars(options: RocketOptions = {}): void {
	if (ready || typeof document === 'undefined' || !supported()) return;
	Object.assign(cfg, options);

	const style = document.createElement('style');
	style.id = STYLE_ID;
	style.textContent = buildCss();
	document.head.appendChild(style);

	if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
		fx = document.createElement('div');
		fx.className = 'rk-fx';
		fx.setAttribute('aria-hidden', 'true');
		fx.innerHTML = '<div class="rk-fx-in"></div>';
		document.body.appendChild(fx);
	}
	ready = true;

	scan(document);
	// scroll 不冒泡,用捕获阶段监听页面上所有容器
	document.addEventListener('scroll', onScroll, { capture: true, passive: true });
	window.addEventListener('load', () => scan(document));

	let pending: Node[] = [];
	let timer = 0;
	new MutationObserver((muts) => {
		for (const m of muts) m.addedNodes.forEach((n) => { if (n instanceof HTMLElement && n !== fx) pending.push(n); });
		if (!pending.length || timer) return;
		timer = window.setTimeout(() => {
			const batch = pending;
			pending = [];
			timer = 0;
			batch.forEach((n) => n.isConnected && scan(n as HTMLElement));
		}, 150);
	}).observe(document.body, { childList: true, subtree: true });
}
