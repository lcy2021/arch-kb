// 组件对比数据的类型。每个"功能位"(slot)对应一篇教程词条,可有多个可选组件(option)。
import type { LangId } from './languages';

export type TemplateKey = 'blog' | 'webapp' | 'api' | 'admin' | 'shop';

export interface OptBase {
	/** 功能位内唯一,kebab-case,如 "rabbitmq" */
	id: string;
	/** 显示名,如 "RabbitMQ" */
	name: string;
	/** 类型标签:开源自建 | 云托管 | 框架内置 | 托管服务 | 自研/手写 */
	kind: string;
	/** 一句话介绍:它是什么、解决什么问题 */
	summary: string;
	/** 优点,2-4 条,每条一句话 */
	pros: string[];
	/** 缺点/代价,2-4 条,必须真实具体,不能为空话 */
	cons: string[];
	/** 适合谁/什么场景 */
	bestFor: string;
	/** 什么情况下不要选它 */
	avoidWhen: string;
	/** 运维负担:自己要花多少精力维护 */
	ops: 'low' | 'mid' | 'high';
	/** 成本类型,简短:免费开源 | 按量付费 | 订阅收费 | 免费额度+付费 | 随框架免费 */
	cost: string;
	/** 仅某语言适用时填;不填表示与语言无关 */
	lang?: LangId;
	/** 仅这些后端框架(框架 option 的 id)可用;不填表示不限框架 */
	fw?: string[];
	/** 仅「界面方案」使用:ssr = 后端直接渲染页面(无需单独前端),spa = 独立前端,builtin = 由全栈框架内置,none = 无界面 */
	group?: 'ssr' | 'spa' | 'builtin' | 'none';
	/** 仅后端框架使用:builtin = 框架自带界面层(如 Next.js 全栈),不再单独选前端 */
	ui?: 'builtin';
	/** 写进提示词的技术栈描述(仅后端框架、前端方案使用) */
	stackPrompt?: string;
	/** 各语言如何接入(键为语言 id,如 cs / py / ts / java / go);不确定就不写 */
	/** 选中该组件后追加到 AGENTS.md 的约束(祈使句,可在 review 中检查;只写该组件特有的、AI 容易违反的) */
	rules?: string[];
	/** 官方资料链接(由 docs-links.ts 按组件名自动补上,不必手填) */
	docs?: string;
	/** 选中该模板时默认选用此组件(原则:当前主流、维护活跃、AI 工具最熟悉);没有则取 recommendedFor 里排在最前的 */
	defaultFor?: TemplateKey[];
	/** 最适合哪些项目模板 */
	recommendedFor?: TemplateKey[];
}

/** 组件:基础字段 + 各语言接入说明(键为 LangId) */
export type Opt = OptBase & Partial<Record<LangId, string>>;

export interface Slot {
	/** 对应教程词条 id,如 "middleware/message-queue" */
	slug: string;
	options: Opt[];
}
