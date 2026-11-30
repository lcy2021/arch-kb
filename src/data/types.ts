// 组件对比数据的类型。每个"功能位"(slot)对应一篇教程词条,可有多个可选组件(option)。
export type TemplateKey = 'blog' | 'webapp' | 'api' | 'admin' | 'shop';

export interface Opt {
	/** 功能位内唯一,kebab-case,如 "rabbitmq" */
	id: string;
	/** 显示名,如 "RabbitMQ" */
	name: string;
	/** 类型标签:开源自建 | 云托管 | 框架内置 | 托管服务 | 自研/手写 */
	kind: string;
	/** 一句话人话介绍(不用术语,术语第一次出现要解释) */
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
	/** 仅某语言适用时填;通用组件不填 */
	lang?: 'cs' | 'py';
	/** 仅这些 Python 框架可用(fastapi / django / flask);不填表示不限框架 */
	fw?: string[];
	/** 写进提示词的技术栈描述(仅后端框架、前端方案使用) */
	stackPrompt?: string;
	/** C# 如何接入(客户端库/集成方式),不确定就不写 */
	cs?: string;
	/** Python 如何接入 */
	py?: string;
	/** 官方资料链接(由 docs-links.ts 按组件名自动补上,不必手填) */
	docs?: string;
	/** 选中该模板时默认选用此组件(原则:当前主流且新手易上手);没有则取 recommendedFor 里排在最前的 */
	defaultFor?: TemplateKey[];
	/** 最适合哪些项目模板 */
	recommendedFor?: TemplateKey[];
}

export interface Slot {
	/** 对应教程词条 id,如 "middleware/message-queue" */
	slug: string;
	options: Opt[];
}
