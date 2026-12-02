// 各语言专属的组件(TypeScript / Rust / Go)。这些功能位的"与语言无关"选项定义在其他文件里,
// 这里只追加该语言特有的库,由 index.ts 合并到同一个 slug。
// 内容为 AI 辅助整理,关键决定前请对照官方文档确认。
import type { LangId } from '../languages';
import type { Opt, Slot, TemplateKey } from '../types';

const ALL: TemplateKey[] = ['webapp', 'api', 'admin', 'shop'];

type Spec = Omit<Opt, 'kind' | 'ops' | 'cost' | 'lang'> & { ops?: Opt['ops']; kind?: string; cost?: string };
const mk = (lang: LangId, _lib: string, s: Spec): Opt => ({ kind: '开源库', ops: 'low', cost: '免费开源', ...s, lang });

export const extensions: Slot[] = [
	{
		slug: 'api/validation',
		options: [
			mk('ts', 'zod', {
				id: 'zod', name: 'zod', summary: 'TypeScript 优先的 schema 校验库:一份定义同时得到运行时校验和静态类型。',
				pros: ['校验与类型推导同源,不会出现"类型对了数据不对"', '生态集成广(Fastify、Hono、tRPC、表单库)', '错误信息结构化,便于统一转成错误响应'],
				cons: ['schema 很大时编译与运行开销可观', '与 NestJS 的 class-validator 风格不同,二选一更清晰', '大版本升级可能有破坏性变更'],
				bestFor: '所有 TypeScript 后端的请求、环境变量和第三方响应校验。', avoidWhen: '团队已统一使用 class-validator(NestJS 默认)且不想引入第二套。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'validator', {
				id: 'validator-rs', name: 'validator', summary: '用结构体字段属性声明校验规则,配合 Axum / Actix 提取器在入口拒绝脏数据。',
				pros: ['声明式,请求结构一目了然', '与 serde 反序列化配合,类型和校验在同一处', '可自定义校验函数'],
				cons: ['复杂跨字段规则要写自定义函数', '错误信息需要自行转成统一错误响应', '属性写错要到运行时才发现'],
				bestFor: '所有 Rust 接口的请求体与参数校验。', avoidWhen: '规则高度动态、需要配置化时(考虑规则引擎)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'go-playground/validator', {
				id: 'go-validator', name: 'go-playground/validator', summary: 'Go 里最常用的结构体校验库,用 struct tag 声明规则。',
				pros: ['声明式 tag,Gin 等框架已集成', '规则丰富,支持跨字段与自定义校验', '社区使用广泛'],
				cons: ['规则写在字符串 tag 里,拼写错误编译期发现不了', '错误信息需要自行本地化与结构化', '复杂业务规则仍要写在业务层'],
				bestFor: '请求结构体的格式与范围校验。', avoidWhen: '规则大多是业务语义(应放业务层)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/rate-limiting',
		options: [
			mk('ts', 'rate-limiter-flexible', {
				id: 'rate-limiter-flexible', name: 'rate-limiter-flexible', summary: '框架无关的限流库,支持内存与 Redis 等后端,可做多实例共享计数。',
				pros: ['支持 Redis,多实例下计数一致', '算法与粒度可配置(按 IP、用户、接口)', '不绑定具体框架'],
				cons: ['需要自己写中间件接入框架', 'Redis 故障时的降级策略要自己定', '配置项较多'],
				bestFor: '多实例部署、需要按用户或接口限流的 Node 服务。', avoidWhen: '只有单个实例且限流要求很简单(用框架自带插件)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'governor', {
				id: 'governor', name: 'governor', summary: '基于 GCRA 的 Rust 限流库,适合单进程内按 key 限流。',
				pros: ['实现成熟,性能好', '可按 key 做细粒度限流', '不绑定具体 Web 框架'],
				cons: ['默认是进程内计数,多实例不共享', '分布式要自己接存储或放到网关', '被限流后的响应格式要自己统一'],
				bestFor: '需要按用户 / IP / 接口限流的 Rust 服务。', avoidWhen: '限流已在网关层统一实现。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'golang.org/x/time/rate', {
				id: 'x-time-rate', name: 'x/time/rate', summary: 'Go 官方扩展库里的令牌桶限流器,单进程内使用。',
				pros: ['官方扩展库维护,额外依赖极少', '接口简单,包一层中间件就能用', '实现很轻,单机上的限流性能好'],
				cons: ['计数只在本进程,多实例之间不共享', '按 IP 或用户限流时,要自己清理过期项', '没有现成的多实例共享计数后端'],
				bestFor: '单实例服务,或在网关层做全局限流、应用层只做兜底。', avoidWhen: '多实例且需要全局一致的限流(用 Redis 方案)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/timeouts-retries',
		options: [
			mk('rs', 'tower', {
				id: 'tower-retry', name: 'tower (超时/重试)', fw: ['axum'], summary: '用 Tower 的超时与重试中间件包住对外 HTTP 调用,失败按策略重试。',
				pros: ['超时、重试以中间件组合,不散落在业务里', '与 Axum、reqwest 同属 Tower 生态', '可按调用分别配置'],
				cons: ['熔断、舱壁需要另选组件', '默认参数不一定适合你的下游', '只应对幂等操作启用重试'],
				bestFor: '调用多个下游服务的 Rust 后端。', avoidWhen: '只有一两个稳定下游,简单超时即可。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
		],
	},
	{
		slug: 'middleware/background-jobs',
		options: [
			mk('ts', 'bullmq', {
				id: 'bullmq', name: 'BullMQ', ops: 'mid', summary: '基于 Redis 的 Node.js 任务队列:延迟任务、重试、重复任务、并发控制。',
				pros: ['功能完整:延迟、重试、限速、优先级、重复任务', 'TypeScript 友好,社区活跃', '可独立 worker 进程水平扩展'],
				cons: ['依赖 Redis,Redis 数据丢失会丢任务', '需要自己部署 worker 进程并做监控', '任务必须写成幂等的'],
				bestFor: '发邮件、导出、第三方调用等异步任务。', avoidWhen: '只有极少量定时任务(用系统 cron 或平台定时器更简单)。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
			mk('rs', 'tokio-cron-scheduler', {
				id: 'tokio-cron', name: 'tokio-cron-scheduler', summary: '在 Tokio 运行时里按 cron 表达式跑定时任务。',
				pros: ['与 Tokio 同一运行时,无需另起调度器', 'cron 表达式直观', '适合报表、过期清理等轻量定时'],
				cons: ['多实例会重复执行,需要分布式锁或单实例调度', '进程重启会丢掉内存中的任务状态', '不是消息队列,不适合高吞吐异步任务'],
				bestFor: '定时任务、报表生成、过期清理。', avoidWhen: '需要大量异步任务削峰(用消息队列)。',
				recommendedFor: ['admin'], defaultFor: ['admin'],
			}),
			mk('rs', 'apalis', {
				id: 'apalis', name: 'apalis', ops: 'mid', summary: 'Rust 的后台任务框架:可用 Redis、PostgreSQL、SQLite 等存储任务,带重试、延迟和 cron 调度。',
				pros: ['任务持久化到 Redis 或数据库,进程重启不丢', '内置重试与并发控制,也能按 cron 调度', '基于 Tower 中间件,可复用超时、限流等层'],
				cons: ['生态和文档不如 Celery、BullMQ 成熟', '版本迭代较快,升级时要看变更说明', '任务必须写成幂等的'],
				bestFor: '发邮件、导出、第三方调用等需要重试的异步任务。', avoidWhen: '只有少量定时任务(用 tokio-cron-scheduler 更轻)。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
			mk('go', 'hibiken/asynq', {
				id: 'asynq', name: 'asynq', ops: 'mid', summary: '基于 Redis 的 Go 任务队列:重试、延迟、优先级,带 Web 监控面板。',
				pros: ['API 简洁,重试与延迟开箱即用', '有官方监控面板与 CLI', '易于水平扩展 worker'],
				cons: ['依赖 Redis', '任务必须幂等', '与 Postgres 事务无法原子绑定(需要 outbox 配合)'],
				bestFor: '发邮件、导出、第三方调用等异步任务。', avoidWhen: '需要与数据库事务强一致的任务入队(考虑基于 Postgres 的队列)。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
		],
	},
	{
		slug: 'data/orm',
		options: [
			mk('ts', 'prisma', {
				id: 'prisma', name: 'Prisma', summary: '以 schema 文件为中心的 TypeScript ORM,查询结果有完整类型。',
				pros: ['类型安全,自动补全体验好', 'schema 即文档,迁移工具一体', '上手快,生态成熟'],
				cons: ['复杂 SQL 和报表查询要用原生查询', '客户端需要代码生成并依赖驱动适配器,体积仍略大于 Drizzle', '对数据库特有功能支持有限'],
				bestFor: '大多数 CRUD 为主的 TypeScript 后端。', avoidWhen: '大量复杂 SQL,或对包体积与冷启动极致敏感(Drizzle 更轻)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', 'drizzle-orm', {
				id: 'drizzle', name: 'Drizzle ORM', summary: '轻量、接近 SQL 的 TypeScript ORM,用代码定义表结构。',
				pros: ['写法贴近 SQL,可控性强', '体积小,适合 Serverless', '类型推导好,无需代码生成'],
				cons: ['相对年轻,版本变化较快', '关系查询的写法需要适应', '周边资料少于 Prisma'],
				bestFor: '熟悉 SQL、追求轻量与可控的项目。', avoidWhen: '团队希望高度封装、少写 SQL。',
				recommendedFor: [],
			}),
			mk('rs', 'sqlx', {
				id: 'sqlx', name: 'SQLx', summary: '编译期可检查 SQL 的异步数据库库,没有传统 ORM 的隐式加载。',
				pros: ['SQL 可控,可选编译期校验', '异步与连接池内置', '与 Axum 的社区搭配最常见'],
				cons: ['动态条件查询要自己拼', '关系加载要手写', '编译期校验需要能连上数据库或使用离线数据'],
				bestFor: '以显式 SQL 为主的 Rust 服务。', avoidWhen: '希望少写 SQL、用实体关系自动加载。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'sea-orm', {
				id: 'sea-orm', name: 'SeaORM', summary: '异步 ORM:实体、关联和迁移一体,适合 CRUD 为主的 Rust 项目。',
				pros: ['实体与关联写法接近常见 ORM', '自带迁移工具', '异步,可配合 Axum / Actix'],
				cons: ['复杂 SQL 仍要退回原生查询', '生成代码与宏有学习成本', '社区体量小于 SQLx'],
				bestFor: 'CRUD 为主、希望少手写 SQL 的项目。', avoidWhen: '对 SQL 可控性和编译期检查要求很高。',
				recommendedFor: [],
			}),
			mk('go', 'sqlc', {
				id: 'sqlc', name: 'sqlc', summary: '写 SQL,自动生成类型安全的 Go 代码,没有运行时 ORM 层。',
				pros: ['SQL 可控,生成的代码类型安全', '没有运行时反射,性能好', '与迁移工具搭配清晰'],
				cons: ['动态条件查询写起来麻烦', '要维护 SQL 文件与生成流程', '不提供关系加载等 ORM 功能'],
				bestFor: '偏好显式 SQL、重视可维护性的 Go 服务。', avoidWhen: '大量动态筛选条件、希望用对象方式拼查询。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'gorm.io/gorm', {
				id: 'gorm', name: 'GORM', summary: 'Go 里最流行的 ORM,支持关联、钩子和自动迁移。',
				pros: ['功能全,上手快', '社区与资料最多', '关联加载、事务封装方便'],
				cons: ['反射与链式 API 容易写出低效 SQL', '自动迁移不适合生产环境', '隐式行为较多,排查成本高'],
				bestFor: '快速开发、CRUD 为主的项目。', avoidWhen: '对 SQL 可控性与性能要求很高。',
				recommendedFor: [],
			}),
		],
	},
	{
		slug: 'data/migrations',
		options: [
			mk('ts', 'prisma migrate', {
				id: 'prisma-migrate', name: 'Prisma Migrate', summary: '根据 Prisma schema 生成并执行 SQL 迁移文件。',
				pros: ['迁移由 schema 差异自动生成', '开发与生产命令区分清晰(dev / deploy)', '与 Prisma 客户端同源'],
				cons: ['只适用于使用 Prisma 的项目', '复杂变更需要手改生成的 SQL', '对多环境漂移检测要靠流程保证'],
				bestFor: '使用 Prisma 的项目。', avoidWhen: '没有使用 Prisma。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', 'drizzle-kit', {
				id: 'drizzle-kit', name: 'drizzle-kit', summary: 'Drizzle ORM 配套的迁移生成与执行工具。',
				pros: ['由 schema 差异生成 SQL 迁移', '迁移文件是纯 SQL,易于审查', '与 Drizzle 同源'],
				cons: ['只适用于使用 Drizzle 的项目', '工具迭代快,需关注版本说明', '破坏性变更需要人工拆分'],
				bestFor: '使用 Drizzle ORM 的项目。', avoidWhen: '没有使用 Drizzle。',
				recommendedFor: [],
			}),
			mk('go', 'pressly/goose', {
				id: 'goose', name: 'goose', summary: 'Go 的数据库迁移工具,迁移用 SQL 或 Go 编写,可嵌入程序运行。',
				pros: ['SQL 迁移文件直观', '支持 Go 迁移处理复杂数据订正', '可作为库嵌入,也有命令行'],
				cons: ['迁移顺序与冲突要靠团队流程管理', '不会自动根据模型生成迁移', '回滚脚本需要自己写好并验证'],
				bestFor: '使用 sqlc 或手写 SQL 的 Go 项目。', avoidWhen: '希望由模型自动生成迁移。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'sqlx-cli (sqlx migrate)', {
				id: 'sqlx-migrate', name: 'SQLx migrate', summary: 'SQLx 自带的 SQL 迁移工具:写纯 SQL 文件,用 sqlx-cli 或在程序启动时执行。',
				pros: ['迁移文件是纯 SQL,审查直观', '与 SQLx 同源,Axum 项目最常见', '可在 CI 与启动时统一跑 migrate'],
				cons: ['不会根据模型自动生成迁移', '回滚脚本要自己写并验证', '多环境漂移要靠流程与检查兜底'],
				bestFor: '使用 SQLx 的 Rust 项目。', avoidWhen: '希望由实体模型自动生成迁移(看 SeaORM 迁移)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'ops/logging',
		options: [
			mk('ts', 'pino', {
				id: 'pino', name: 'pino', summary: '高性能的 Node.js 结构化(JSON)日志库,Fastify 默认使用。',
				pros: ['性能好,输出结构化 JSON', '支持字段脱敏(redact)', '生态完善,可对接各类日志平台'],
				cons: ['默认输出不便人读,开发时需配 pino-pretty', '异步传输在进程崩溃时可能丢最后几条', '需要自己约定请求 ID 的传递'],
				bestFor: '所有 Node.js 后端的应用日志。', avoidWhen: '框架已强制使用其他日志体系。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'tracing + tracing-subscriber', {
				id: 'tracing', name: 'tracing + tracing-subscriber', summary: 'Rust 事实标准的结构化日志与 span,可输出 JSON。',
				pros: ['span 可携带请求 ID 贯穿调用链', 'JSON 输出便于对接日志平台', '与 Tokio、Axum 集成成熟'],
				cons: ['订阅器与过滤器配置需要自己约定', '日志级别过细会拖慢性能', '旧代码里的 log crate 要做桥接'],
				bestFor: '所有 Rust 后端的应用日志。', avoidWhen: '已统一使用其他日志门面且短期不迁移。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'log/slog', {
				id: 'slog', name: 'log/slog(标准库)', summary: 'Go 标准库自带的结构化日志,支持 JSON 输出与日志级别。',
				pros: ['标准库,零依赖', '结构化键值,JSON 与文本输出可切换', '可与 context 配合携带请求 ID'],
				cons: ['功能比第三方库精简(如采样、脱敏需自己封装)', '旧代码迁移要统一入口', '需要约定字段命名'],
				bestFor: '所有 Go 后端的应用日志。', avoidWhen: '需要高级特性且团队已有统一第三方日志库。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'ops/config-environments',
		options: [
			mk('ts', 'zod + dotenv', {
				id: 'zod-env', name: 'zod 校验环境变量', summary: '启动时用 zod 解析并校验环境变量,缺失或格式错误直接启动失败。',
				pros: ['配置错误在启动时暴露,不是运行中才炸', '得到带类型的配置对象', '与请求校验共用同一套库'],
				cons: ['要自己写加载与分层逻辑', '不提供配置中心能力', '需要纪律避免到处直接读 process.env'],
				bestFor: '所有 TypeScript 后端的配置管理。', avoidWhen: '已有统一的配置中心且由它注入类型化配置。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('rs', 'figment 或 envy', {
				id: 'figment-config', name: 'figment / 环境变量', summary: '用 figment 或 envy 把环境变量和配置文件绑定为类型化配置,启动时校验。',
				pros: ['缺失或格式错误在启动时失败', '得到带类型的配置结构', '环境变量可覆盖文件配置'],
				cons: ['来源优先级要自己理清', '敏感配置仍需配合密钥管理', '不提供配置中心'],
				bestFor: '所有 Rust 项目的配置管理。', avoidWhen: '已有统一配置中心注入类型化配置。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'caarlos0/env', {
				id: 'go-env-config', name: 'env 绑定到结构体', summary: '用 struct tag 把环境变量解析为类型化配置结构体,启动时校验必填项。',
				pros: ['依赖轻,写法简单', '必填项缺失启动即失败', '配置集中在一个结构体'],
				cons: ['不提供配置中心能力', '嵌套配置的 tag 写法需要约定', '需要纪律避免到处直接读 os.Getenv'],
				bestFor: '所有 Go 后端的配置管理。', avoidWhen: '已有统一配置中心。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'security/authn-authz',
		options: [
			mk('rs', 'axum extractors + tower-sessions / jsonwebtoken', {
				id: 'axum-auth', name: 'Axum 提取器鉴权', fw: ['axum'], summary: '用 Axum 提取器读取会话或 JWT,在进入业务前完成认证与授权。',
				pros: ['鉴权失败在提取器里返回,路由保持干净', '会话用 tower-sessions,或改发 JWT', '能和 Tower 中间件叠在一起使用'],
				cons: ['注册、CSRF 和登录流程都要自己组装', '某个路由漏挂提取器,请求就会被放过', '多台实例上的会话必须放进共享存储'],
				bestFor: '所有 Axum 项目的登录与权限。', avoidWhen: '认证已完全交给外部身份服务且网关统一鉴权(仍建议校验令牌)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/error-handling',
		options: [
			mk('rs', 'thiserror + axum IntoResponse', {
				id: 'axum-error', name: 'thiserror + IntoResponse', fw: ['axum'], summary: '用 thiserror 定义错误类型,并为它实现 IntoResponse,全站统一错误响应。',
				pros: ['错误类型集中,路由直接返回 Result', '可映射为统一的 JSON 结构', '保留错误来源,便于记日志'],
				cons: ['业务错误码要自己扩展字段', '要约定哪些信息可以对外', '每个错误变体都要自己映射到状态码和响应体'],
				bestFor: '所有 Axum 接口的统一错误响应。', avoidWhen: '客户端已强依赖其他错误结构。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'security/authn-authz',
		options: [
			mk('ts', 'passport + 会话 / JWT 策略', {
				id: 'passport', name: 'Passport', summary: 'Node.js 里最经典的认证中间件,用"策略"对接本地账号密码、OAuth、JWT 等多种登录方式。',
				pros: ['常见登录方式几乎都有现成策略', 'Nest、Express、Fastify 都能集成', '换一种登录方式时,用法不用大改'],
				cons: ['只管认证这一步,会话和权限要自己搭', '各个策略包的质量和维护情况参差不齐', '类型声明不完整,经常要自己补'],
				bestFor: '需要自己掌控账号体系、登录方式较多的 Node 后端。', avoidWhen: '想要开箱即用的账号、会话、多因素认证(考虑托管身份服务或 Keycloak)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', 'better-auth', {
				id: 'better-auth', name: 'Better Auth', summary: '框架无关的 TypeScript 认证库,内置账号、会话、OAuth、多因素等能力,可挂到多种后端与全栈框架。',
				pros: ['账号、会话、社交登录和多因素都有', '类型安全,可接 Prisma 等 ORM', 'Next.js、Nuxt 和 Hono 都能接'],
				cons: ['项目还比较年轻,接口变化要持续看', '想深度定制时,要读源码和插件机制', '安全审计做了多少、能否长期维护要评估'],
				bestFor: '以 TypeScript 全栈为主、想快速得到完整账号体系的项目。', avoidWhen: '合规要求必须使用经过长期验证的成熟身份系统(考虑 Keycloak 等)。',
				recommendedFor: [],
			}),
			mk('go', 'alexedwards/scs', {
				id: 'scs-sessions', name: 'scs 会话管理', summary: 'Go 的 HTTP 会话管理库,支持 Cookie、多种存储后端(内存、Redis、SQL),配合标准库使用。',
				pros: ['与 net/http 完全兼容,几乎无侵入', '多种存储后端可选,Redis / PostgreSQL 都有现成实现', '提供会话续期与令牌轮换'],
				cons: ['只管会话,密码校验、账号体系、权限要自己实现', '需要自己做登录限流与 CSRF 防护', '多实例部署必须使用共享存储'],
				bestFor: '服务端渲染或 Cookie 会话为主的 Go 应用。', avoidWhen: '以 App / 第三方为主要客户端、需要无状态令牌(用 JWT 方案)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/error-handling',
		options: [
			mk('ts', '框架统一异常处理钩子', {
				id: 'ts-error-handler', name: '统一异常处理钩子', summary: '用框架提供的全局钩子(Fastify setErrorHandler、NestJS ExceptionFilter、Hono onError)集中把异常转成统一错误响应。',
				pros: ['所有错误出口集中在一处,格式一致', '业务代码抛出带错误码的自定义错误即可', '可在这里统一记录日志并附带请求 ID'],
				cons: ['需要自己约定错误码体系与响应结构', '要区分可对外与不可对外的错误信息', '异步代码中漏掉 await 会绕过处理器'],
				bestFor: '所有 TypeScript 后端的统一错误响应。', avoidWhen: '已强制使用特定错误规范且有网关统一转换。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', '错误中间件 + errors.Is / As', {
				id: 'go-error-middleware', name: '错误中间件 + errors.Is / As', summary: 'handler 返回 error,由统一的中间件用 errors.Is / errors.As 把错误映射成统一的响应结构。',
				pros: ['错误处理逻辑集中,handler 保持简洁', '利用标准库的错误包装,保留调用上下文', '易于记录日志并附带请求 ID'],
				cons: ['要自己定义 handler 签名与错误类型', '标准库不提供统一的错误响应规范', '需要纪律保证每个错误都被映射'],
				bestFor: '所有 Go 后端的统一错误响应。', avoidWhen: '已有统一的 RPC / 网关层错误转换。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/timeouts-retries',
		options: [
			mk('ts', 'cockatiel', {
				id: 'cockatiel', name: 'cockatiel', summary: 'TypeScript 的容错库:重试、熔断、超时、舱壁隔离,可组合使用。',
				pros: ['重试、熔断、超时、舱壁齐全且可组合', '类型友好,API 清晰', '不绑定框架或 HTTP 库'],
				cons: ['需要自己把策略接入具体的 HTTP / 数据库调用', '默认参数不一定适合你的场景', '只对幂等操作启用重试,这点要靠纪律保证'],
				bestFor: '调用多个下游服务的 Node 后端。', avoidWhen: '只有一两个稳定下游,AbortSignal.timeout 加简单重试即可。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
			mk('go', 'context 超时 + cenkalti/backoff', {
				id: 'go-backoff', name: 'context 超时 + backoff 重试', summary: '用 context.WithTimeout 控制每次调用的超时,用 backoff 库做指数退避与抖动重试。',
				pros: ['超时与取消是 Go 的原生机制,全链路传递', 'backoff 库小而专注,可配置最大次数与抖动', '没有框架绑定'],
				cons: ['熔断、舱壁需要另选库(如 sony/gobreaker)', '要避免对非幂等操作重试', '重试期间要尊重外层 context 的取消'],
				bestFor: '所有 Go 后端对外调用的超时与重试。', avoidWhen: '重试逻辑已由服务网格或 SDK 统一处理。',
				recommendedFor: ['api', 'shop'], defaultFor: ['api', 'shop'],
			}),
		],
	},
	{
		slug: 'ops/health-check',
		options: [
			mk('rs', 'axum 路由', {
				id: 'axum-health', name: '/healthz 手写探针', fw: ['axum'], summary: '在 Axum 上提供 /healthz,就绪探针里检查数据库等依赖。',
				pros: ['没有额外框架,路径和检查项完全可控', '可拆成存活与就绪两个路由', '与 Kubernetes httpGet 探针直接对应'],
				cons: ['数据库、Redis 等检查要自己写', '检查过重会拖慢探针', '指标端点需要另接 prometheus exporter'],
				bestFor: '所有 Axum 项目的健康检查与探针。', avoidWhen: '探针已由服务网格统一提供且不需要应用级检查。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', '@nestjs/terminus', {
				id: 'nest-terminus', name: 'NestJS Terminus', fw: ['nestjs'], summary: 'NestJS 官方的健康检查模块,内置数据库、HTTP、内存等常用检查。',
				pros: ['官方维护,与 NestJS 集成顺畅', '内置常用的依赖检查', '输出格式与 Kubernetes 探针兼容'],
				cons: ['只适用于 NestJS', '检查项过多会拖慢探针', '需要自己区分 liveness 与 readiness'],
				bestFor: '所有 NestJS 项目的健康检查。', avoidWhen: '非 NestJS 项目(手写 /healthz 即可)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'net/http /healthz', {
				id: 'go-healthz', name: 'Go /healthz 手写探针', summary: '用标准库或 chi/Gin 暴露 /healthz 与 /readyz,就绪探针里检查数据库等依赖。',
				pros: ['零额外框架,路径和检查项完全可控', '可拆成存活与就绪两个路由', '与 Kubernetes httpGet 探针直接对应'],
				cons: ['数据库、Redis 等检查要自己写', '检查过重会拖慢探针', '指标端点需要另接 prometheus 客户端'],
				bestFor: '所有 Go 项目的健康检查与探针。', avoidWhen: '探针已由服务网格统一提供且不需要应用级检查。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'middleware/outbox-pattern',
		options: [
			mk('rs', 'sqlx + 后台轮询', {
				id: 'sqlx-outbox', name: 'SQLx Outbox 表', fw: ['axum'], summary: '业务事务里把待投递事件写入 outbox 表,后台任务轮询后再发出,失败可重试。',
				pros: ['事件与业务数据在同一个事务里落库', '失败可以重新投递', '只依赖 SQLx,没有额外框架'],
				cons: ['轮询间隔和行锁要自己写对', '重复投递要求消费者幂等', '多实例要用 FOR UPDATE SKIP LOCKED 避免抢同一行'],
				bestFor: '已使用 SQLx、希望可靠投递事件的项目。', avoidWhen: '事件不必和数据库事务绑定,或投递流程要完全另做。',
				recommendedFor: ['shop'], defaultFor: ['shop'],
			}),
			mk('ts', 'Prisma / Drizzle + 后台轮询', {
				id: 'ts-outbox', name: 'Outbox 表 + Worker', summary: '业务事务里把待投递事件写入 outbox 表,独立 worker 轮询后再发到队列或 HTTP,失败可重试。',
				pros: ['事件与业务数据在同一个事务里落库', '可用 BullMQ 或自写轮询做投递', '不绑定特定消息框架'],
				cons: ['轮询间隔、行锁与幂等要自己设计', '多实例要用 SKIP LOCKED 或租约避免抢同一行', '重复投递要求消费者幂等'],
				bestFor: '已用 Prisma/Drizzle、需要可靠投递领域事件的 Node 项目。', avoidWhen: '事件不必和数据库事务绑定。',
				recommendedFor: ['shop'], defaultFor: ['shop'],
			}),
			mk('go', 'database/sql + 后台轮询', {
				id: 'go-outbox', name: 'Outbox 表 + Worker', summary: '业务事务里写入 outbox 表,后台 goroutine 或独立进程用 FOR UPDATE SKIP LOCKED 拉取并投递。',
				pros: ['与业务数据同一事务落库', '标准库即可实现,依赖少', '失败可重试,适合电商下单等场景'],
				cons: ['轮询与锁语义要写对', '重复投递要求消费者幂等', '没有现成框架时样板代码较多'],
				bestFor: '需要可靠投递事件的 Go 服务。', avoidWhen: '事件不必和数据库事务绑定,或已有 CDC 流水线。',
				recommendedFor: ['shop'], defaultFor: ['shop'],
			}),
		],
	},
	{
		slug: 'middleware/realtime',
		options: [
			mk('ts', 'socket.io', {
				id: 'socketio', name: 'Socket.IO', summary: 'Node.js 上最常用的实时通信库,在 WebSocket 之上提供房间、广播、断线重连与降级传输。',
				pros: ['房间、命名空间、广播等能力开箱即用', '自带断线重连与确认机制', '与 NestJS(@nestjs/websockets)、Express、Fastify 均有集成'],
				cons: ['有自己的协议,客户端必须使用 Socket.IO 客户端库', '多实例部署需要 Redis 等适配器广播', '连接上的认证与逐消息的权限校验要自己做'],
				bestFor: '聊天、协作、实时通知等需要房间与广播的 Node 项目。', avoidWhen: '只需要单向推送(用 SSE 更简单),或需要标准 WebSocket 与第三方客户端互通。',
				recommendedFor: [],
			}),
			mk('rs', 'axum + tokio-tungstenite', {
				id: 'axum-ws', name: 'Axum WebSocket', fw: ['axum'], summary: '用 Axum 的 WebSocket 升级与 tokio-tungstenite 做双向实时通道。',
				pros: ['与 Axum 路由一体,类型与中间件可复用', '标准 WebSocket,客户端不绑私有协议', '可在连接上做鉴权后再升级'],
				cons: ['房间、广播、重连要自己设计或另选库', '多实例广播需要 Redis 等外部通道', 'SSE 单向推送时用手写流更简单'],
				bestFor: '需要标准 WebSocket 的 Rust 后端。', avoidWhen: '只要单向推送(用 SSE)。',
				recommendedFor: [],
			}),
			mk('go', 'gorilla/websocket 或 coder/websocket', {
				id: 'go-websocket', name: 'Go WebSocket', summary: '用 gorilla/websocket 或标准库友好的 coder/websocket 做双向实时通道。',
				pros: ['生态成熟,资料多', '标准 WebSocket,易与任意客户端互通', '可挂在 net/http、chi、Gin 上'],
				cons: ['房间与广播要自己实现', '多实例需要外部 pub/sub', '连接认证与心跳要自己写'],
				bestFor: '需要标准 WebSocket 的 Go 后端。', avoidWhen: '只要单向推送(用 SSE)。',
				recommendedFor: [],
			}),
		],
	},

];
