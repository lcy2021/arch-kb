// 后端运行时版本选项。框架和前端不在这里:它们是架构图里的模块,
// 数据见 components/stack.ts,教程见 architecture/backend-framework 与 frontend/frontend-framework。
// 版本以各项目官方发布节奏为准(参考 endoflife.date),过期后请更新 default 与列表。
// 最近核对:2026-11-30(.NET 10 为 LTS;.NET 11 于 2026-11-10 发布,非 LTS;Python 3.14 稳定,3.15 于 2026-10 发布)。

export interface VersionChoice {
	id: string;
	name: string;
	/** 一句话说明(给不懂技术的人看) */
	note: string;
	/** 写进提示词的描述 */
	prompt: string;
}

export const versions: Record<'cs' | 'py', { label: string; items: VersionChoice[]; default: string }> = {
	cs: {
		label: 'C# / ASP.NET Core',
		default: 'net10',
		items: [
			{ id: 'net10', name: '.NET 10(LTS,默认)', note: '长期支持版,推荐用于新项目', prompt: '.NET 10(LTS)' },
			{ id: 'net11', name: '.NET 11(最新,非 LTS)', note: '刚发布,支持期较短,想尝鲜再选', prompt: '.NET 11' },
		],
	},
	py: {
		label: 'Python',
		default: 'py314',
		items: [
			{ id: 'py314', name: 'Python 3.14(默认)', note: '当前成熟稳定版', prompt: 'Python 3.14' },
			{ id: 'py313', name: 'Python 3.13', note: '更保守,第三方库兼容性最稳', prompt: 'Python 3.13' },
			{ id: 'py315', name: 'Python 3.15(刚发布)', note: '最新,部分库可能还没跟上', prompt: 'Python 3.15' },
		],
	},
};
