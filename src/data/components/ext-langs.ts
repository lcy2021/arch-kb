// 各语言专属的组件(TypeScript / Java / Go)。这些功能位的"与语言无关"选项定义在其他文件里,
// 这里只追加该语言特有的库,由 index.ts 合并到同一个 slug。
// 内容为 AI 辅助整理,关键决定前请对照官方文档确认。
import type { LangId } from '../languages';
import type { Opt, Slot, TemplateKey } from '../types';

const ALL: TemplateKey[] = ['webapp', 'api', 'admin', 'shop'];

type Spec = Omit<Opt, 'kind' | 'ops' | 'cost' | 'lang'> & { ops?: Opt['ops']; kind?: string; cost?: string };
const mk = (lang: LangId, lib: string, s: Spec): Opt => ({ kind: '开源库', ops: 'low', cost: '免费开源', ...s, lang, [lang]: lib });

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
			mk('java', 'jakarta.validation(Hibernate Validator)', {
				id: 'bean-validation', name: 'Bean Validation', summary: 'Java 标准的校验注解(@NotNull、@Size 等),Spring Boot 与 Quarkus 均内置支持。',
				pros: ['标准规范,框架通用', '注解声明式,请求对象一目了然', '可自定义约束,支持分组校验'],
				cons: ['复杂的跨字段规则要写自定义校验器', '默认错误结构需要自行转换为统一错误格式', '校验只在被标注 @Valid 的入口生效,漏标就失效'],
				bestFor: '所有 Java 接口的请求体与参数校验。', avoidWhen: '规则高度动态、需要配置化时(考虑规则引擎)。',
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
			mk('java', 'Bucket4j', {
				id: 'bucket4j', name: 'Bucket4j', summary: '基于令牌桶算法的 Java 限流库,支持本地与分布式(Redis 等)存储。',
				pros: ['令牌桶实现成熟,支持分布式后端', '与 Spring Boot 有现成的 starter', '可按 key 细粒度限流'],
				cons: ['分布式模式要额外引入后端与配置', '规则散落在代码里时难以统一管理', '被限流后的响应格式要自己统一'],
				bestFor: '需要按用户 / IP / 接口限流的 Java 服务。', avoidWhen: '限流已在网关层统一实现。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('go', 'golang.org/x/time/rate', {
				id: 'x-time-rate', name: 'x/time/rate', summary: 'Go 官方扩展库里的令牌桶限流器,单进程内使用。',
				pros: ['官方维护,依赖极少', 'API 简单,易于封装成中间件', '性能好'],
				cons: ['只在单进程内计数,多实例下不共享', '按 IP / 用户限流时要自己管理 limiter 的创建与过期清理', '没有现成的分布式后端'],
				bestFor: '单实例服务,或在网关层做全局限流、应用层只做兜底。', avoidWhen: '多实例且需要全局一致的限流(用 Redis 方案)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/timeouts-retries',
		options: [
			mk('java', 'Resilience4j', {
				id: 'resilience4j', name: 'Resilience4j', summary: 'Java 的容错库:重试、熔断、限流、舱壁隔离,与 Spring Boot 集成良好。',
				pros: ['重试、熔断、舱壁等模式齐全', '与 Spring Boot / Micrometer 集成,指标现成', '函数式风格,易于组合'],
				cons: ['配置项多,默认值不一定适合你的场景', '过度组合会让调用链难以理解', '必须只对幂等操作启用重试'],
				bestFor: '调用多个下游服务的 Java 后端。', avoidWhen: '只有一两个稳定下游,简单超时即可。',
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
			mk('java', 'Spring @Scheduled + Quartz', {
				id: 'spring-scheduling-quartz', name: 'Spring Scheduling + Quartz', fw: ['spring-boot'], summary: '简单定时用 @Scheduled,需要持久化、集群、动态调度时用 Quartz。',
				pros: ['@Scheduled 零额外依赖', 'Quartz 支持持久化与集群调度', '与 Spring 事务、依赖注入集成'],
				cons: ['@Scheduled 在多实例下会重复执行,需配合 ShedLock 等分布式锁', 'Quartz 配置与表结构较重', '不是消息队列,不适合高吞吐异步任务'],
				bestFor: '定时任务、报表生成、过期清理。', avoidWhen: '需要大量异步任务削峰(用消息队列)。',
				recommendedFor: ['api', 'admin', 'shop'], defaultFor: ['api', 'admin', 'shop'],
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
				cons: ['复杂 SQL 和报表查询要用原生查询', '生成的客户端与运行时较重', '对数据库特有功能支持有限'],
				bestFor: '大多数 CRUD 为主的 TypeScript 后端。', avoidWhen: '大量复杂 SQL 或对 Serverless 冷启动体积极敏感。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', 'drizzle-orm', {
				id: 'drizzle', name: 'Drizzle ORM', summary: '轻量、接近 SQL 的 TypeScript ORM,用代码定义表结构。',
				pros: ['写法贴近 SQL,可控性强', '体积小,适合 Serverless', '类型推导好,无需代码生成'],
				cons: ['相对年轻,版本变化较快', '关系查询的写法需要适应', '周边资料少于 Prisma'],
				bestFor: '熟悉 SQL、追求轻量与可控的项目。', avoidWhen: '团队希望高度封装、少写 SQL。',
				recommendedFor: [],
			}),
			mk('java', 'spring-boot-starter-data-jpa', {
				id: 'spring-data-jpa', name: 'Spring Data JPA(Hibernate)', fw: ['spring-boot'], summary: 'Spring 的标准数据访问方案:Repository 接口加 Hibernate,声明式查询。',
				pros: ['Repository 接口几乎不用写实现', '事务、分页、审计集成完整', '资料与经验最丰富'],
				cons: ['懒加载与 N+1 是常见性能坑', '复杂查询要用 JPQL 或原生 SQL', 'Hibernate 的缓存与会话模型有学习成本'],
				bestFor: '以 CRUD 与领域模型为主的 Spring Boot 项目。', avoidWhen: '大量复杂报表查询(考虑 MyBatis 或 jOOQ)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('java', 'mybatis-spring-boot-starter', {
				id: 'mybatis', name: 'MyBatis', summary: '自己写 SQL、由框架负责映射结果的持久层框架,国内企业使用广泛。',
				pros: ['SQL 完全可控,复杂查询方便优化', '国内资料、团队经验多', '学习成本低'],
				cons: ['样板(Mapper + XML)较多', '缺少内置的领域模型与关系管理', 'SQL 分散在 XML 中,需要纪律保持一致'],
				bestFor: '复杂查询多、团队熟悉 SQL 的项目。', avoidWhen: '希望少写 SQL、以领域模型驱动。',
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
			mk('java', 'SLF4J + Logback', {
				id: 'logback', name: 'SLF4J + Logback(结构化)', summary: 'Java 事实标准的日志门面与实现,配合 JSON 编码输出结构化日志。',
				pros: ['Spring Boot 默认,零配置可用', 'MDC 可携带请求 ID 与用户标识', '可切换为 JSON 格式对接日志平台'],
				cons: ['结构化输出需要额外编码器依赖', '配置文件较繁琐', '日志级别误配会拖慢性能'],
				bestFor: '所有 Java 后端的应用日志。', avoidWhen: '已统一使用 Log4j2 的既有体系。',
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
			mk('java', 'Spring Boot 外部化配置', {
				id: 'spring-config', name: 'Spring Boot 外部化配置', fw: ['spring-boot'], summary: 'application.yml 加环境变量覆盖,用 @ConfigurationProperties 绑定为类型化配置。',
				pros: ['内置,多 profile 支持成熟', '@ConfigurationProperties 可做校验', '环境变量可覆盖任意配置'],
				cons: ['配置来源多,优先级需要理解', '敏感配置仍需配合密钥管理', 'yaml 缩进错误难以察觉'],
				bestFor: '所有 Spring Boot 项目。', avoidWhen: '非 Spring 项目。',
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
			mk('java', 'spring-boot-starter-security', {
				id: 'spring-security', name: 'Spring Security', fw: ['spring-boot'], summary: 'Spring 的安全框架:认证、授权、会话、CSRF、OAuth2 一整套。',
				pros: ['功能最完整,覆盖 OAuth2 / OIDC、方法级授权', 'CSRF、会话固定防护等默认开启', '与 Spring MVC 深度集成'],
				cons: ['配置与过滤器链概念复杂,初次上手门槛高', '版本升级中配置写法变化较大', '默认行为多,容易"能跑但不安全"地误配'],
				bestFor: '所有 Spring Boot 项目的登录与权限。', avoidWhen: '认证已完全交给外部身份服务且网关统一鉴权(仍建议保留资源服务器校验)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'api/error-handling',
		options: [
			mk('java', 'ProblemDetail + @RestControllerAdvice', {
				id: 'spring-problemdetail', name: 'ProblemDetail(RFC 9457)', fw: ['spring-boot'], summary: 'Spring 内置的标准错误响应格式,配合全局异常处理器统一输出。',
				pros: ['标准格式,客户端易于解析', '@RestControllerAdvice 集中处理异常', '内置对常见框架异常的映射'],
				cons: ['业务错误码需要自己扩展字段', '需要约定哪些异常对外暴露信息', '与既有自定义格式并存时要迁移'],
				bestFor: '所有 Spring Boot 接口的统一错误响应。', avoidWhen: '客户端已强依赖其他错误结构。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'security/authn-authz',
		options: [
			mk('ts', 'passport + 会话 / JWT 策略', {
				id: 'passport', name: 'Passport', summary: 'Node.js 里最经典的认证中间件,用"策略"对接本地账号密码、OAuth、JWT 等多种登录方式。',
				pros: ['策略生态丰富,几乎所有登录方式都有现成实现', 'NestJS(@nestjs/passport)与 Express / Fastify 均有集成', '概念简单,易于替换登录方式'],
				cons: ['只解决"认证",会话、权限、账号体系要自己搭', '各策略包质量与维护状态参差,需要逐个核对', '类型支持一般,常需要自己补类型声明'],
				bestFor: '需要自己掌控账号体系、登录方式较多的 Node 后端。', avoidWhen: '想要开箱即用的账号、会话、多因素认证(考虑托管身份服务或 Keycloak)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('ts', 'better-auth', {
				id: 'better-auth', name: 'Better Auth', summary: '框架无关的 TypeScript 认证库,内置账号、会话、OAuth、多因素等能力,可挂到多种后端与全栈框架。',
				pros: ['账号、会话、社交登录、多因素等开箱即用', '类型安全,和 Prisma / Drizzle 等 ORM 集成', '支持 Next.js、Nuxt、Hono 等多种框架'],
				cons: ['相对年轻,版本与 API 变化需要持续关注', '深度定制时要读源码与插件机制', '团队需要评估其安全审计与长期维护情况'],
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
			mk('java', 'Spring Boot Actuator', {
				id: 'spring-actuator', name: 'Spring Boot Actuator', fw: ['spring-boot'], summary: 'Spring Boot 内置的运维端点,提供 health、liveness / readiness 探针和指标。',
				pros: ['引入依赖即有 /actuator/health,含 liveness / readiness 分组', '数据库、Redis 等依赖的健康检查自动接入', '与 Micrometer 指标、Kubernetes 探针天然配合'],
				cons: ['默认暴露的端点要手动收紧,避免泄露内部信息', '健康检查过重会拖慢探针响应', '自定义检查需要实现 HealthIndicator'],
				bestFor: '所有 Spring Boot 项目的健康检查与探针。', avoidWhen: '非 Spring Boot 项目。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
			mk('java', 'SmallRye Health', {
				id: 'quarkus-health', name: 'SmallRye Health', fw: ['quarkus'], summary: 'Quarkus 内置的 MicroProfile Health 实现,提供 live / ready / started 端点。',
				pros: ['引入扩展即有 /q/health 端点', '标准的 MicroProfile Health 规范', '与 Kubernetes 探针对应清晰'],
				cons: ['自定义检查要实现 HealthCheck 接口', '端点路径是 Quarkus 特有的(/q/health)', '就绪检查过重会影响探针'],
				bestFor: '所有 Quarkus 项目的健康检查。', avoidWhen: '非 Quarkus 项目。',
				recommendedFor: [], defaultFor: [],
			}),
			mk('ts', '@nestjs/terminus', {
				id: 'nest-terminus', name: 'NestJS Terminus', fw: ['nestjs'], summary: 'NestJS 官方的健康检查模块,内置数据库、HTTP、内存等常用检查。',
				pros: ['官方维护,与 NestJS 集成顺畅', '内置常用的依赖检查', '输出格式与 Kubernetes 探针兼容'],
				cons: ['只适用于 NestJS', '检查项过多会拖慢探针', '需要自己区分 liveness 与 readiness'],
				bestFor: '所有 NestJS 项目的健康检查。', avoidWhen: '非 NestJS 项目(手写 /healthz 即可)。',
				recommendedFor: ALL, defaultFor: ALL,
			}),
		],
	},
	{
		slug: 'middleware/outbox-pattern',
		options: [
			mk('java', 'Spring Modulith 事件发布注册表', {
				id: 'spring-modulith-events', name: 'Spring Modulith 事件发布', fw: ['spring-boot'], summary: '把应用事件持久化到数据库的发布注册表,事务提交后再投递,失败可重新投递,等价于一个现成的 outbox。',
				pros: ['事件与业务数据在同一个事务里落库', '失败的事件可以重新投递', '与 Spring 事件机制一致,改动小'],
				cons: ['需要引入 Spring Modulith 并接受其模块约定', '默认面向应用内事件,发往外部消息队列还需要外部化配置', '重复投递要求消费者幂等'],
				bestFor: '已使用 Spring Boot、希望以最小代价获得可靠事件投递的项目。', avoidWhen: '不是 Spring Boot 项目,或需要完全自定义的投递流程。',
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
		],
	},
	{
		slug: 'middleware/reverse-proxy-gateway',
		options: [
			mk('java', 'spring-cloud-starter-gateway', {
				id: 'spring-cloud-gateway', name: 'Spring Cloud Gateway', summary: '基于 Spring 的 API 网关:路由、过滤器、限流、鉴权前置,用 Java 配置和扩展。',
				pros: ['路由与过滤器可用 Java / 配置灵活扩展', '与 Spring Security、服务发现集成顺畅', '团队用同一套技术栈,排查方便'],
				cons: ['自己要运维一个 Java 网关进程', '性能与资源开销不如专用代理(Nginx / Envoy)', '只适合已使用 Spring 体系的团队'],
				bestFor: '已使用 Spring Boot / Spring Cloud 的微服务入口。', avoidWhen: '单体应用,或只需要简单的反向代理与 HTTPS(用 Nginx / Caddy)。',
				recommendedFor: [],
			}),
		],
	},
];
