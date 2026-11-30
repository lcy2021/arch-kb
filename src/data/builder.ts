// 架构图的分层与场景预设。标题、一句话、阶段、推荐库都从词条 frontmatter 读取,
// 这里只管"放哪一层"和"哪个场景选哪些"。
export const layers = [
	{ key: 'stack', name: '前后端框架', desc: '界面和服务端分别用什么技术搭建', color: '#ec4899',
		slugs: ['frontend/frontend-framework', 'architecture/backend-framework'] },
	{ key: 'entry', name: '入口', desc: '用户的请求最先到达这里', color: '#7c5cff',
		slugs: ['performance/cdn', 'middleware/reverse-proxy-gateway', 'security/https-tls', 'performance/load-balancing', 'api/rate-limiting'] },
	{ key: 'api', name: '接口', desc: '对外提供功能的"窗口"', color: '#0a7c8f',
		slugs: ['api/rest-design', 'api/validation', 'api/error-handling', 'api/idempotency', 'api/pagination', 'api/versioning', 'api/timeouts-retries', 'middleware/realtime'] },
	{ key: 'security', name: '安全', desc: '谁能进来、能做什么', color: '#c026d3',
		slugs: ['security/authn-authz', 'security/password-hashing', 'security/jwt-session', 'security/oauth-sso', 'security/rbac', 'security/web-attacks', 'security/secrets-management', 'security/audit-log'] },
	{ key: 'app', name: '应用结构', desc: '代码怎么组织', color: '#d48806',
		slugs: ['architecture/monolith-vs-microservices', 'architecture/layered-architecture', 'architecture/twelve-factor'] },
	{ key: 'middleware', name: '配套服务', desc: '帮应用分担工作的独立组件', color: '#17b26a',
		slugs: ['middleware/message-queue', 'middleware/outbox-pattern', 'middleware/background-jobs', 'middleware/redis', 'performance/caching', 'middleware/search-engine', 'middleware/object-storage'] },
	{ key: 'data', name: '数据', desc: '数据存在哪、怎么保证不丢不乱', color: '#3b82f6',
		slugs: ['data/database-choice', 'data/orm', 'data/migrations', 'data/indexing', 'data/transactions', 'data/connection-pool', 'data/backup-recovery', 'data/read-write-split', 'data/sharding'] },
	{ key: 'ops', name: '上线与运维', desc: '贯穿全程:上线后能看见、能修、能回滚', color: '#64748b',
		slugs: ['ops/logging', 'ops/metrics-monitoring', 'ops/tracing', 'ops/health-check', 'ops/error-tracking', 'ops/containers', 'ops/ci-cd', 'ops/deployment-strategies', 'ops/config-environments', 'ops/testing-strategy'] },
];

// base: 'required' = 在所有"必须"项的基础上叠加;'none' = 只用 slugs
export const presets = [
	{ key: 'blog', name: '个人网站 / 作品集', icon: '🖼️', desc: '纯展示,没有用户登录', base: 'none',
		slugs: ['frontend/frontend-framework', 'security/https-tls', 'performance/cdn', 'ops/logging', 'ops/ci-cd'] },
	{ key: 'webapp', name: '带登录的 Web 应用', icon: '🔐', desc: '注册登录 + 数据存储', base: 'required',
		slugs: ['architecture/backend-framework', 'frontend/frontend-framework', 'data/orm', 'architecture/layered-architecture', 'performance/caching', 'middleware/redis', 'ops/containers', 'security/audit-log', 'data/database-choice', 'ops/config-environments', 'ops/testing-strategy', 'api/error-handling'] },
	{ key: 'api', name: '小程序 / App 后端', icon: '📱', desc: '给手机端提供接口', base: 'required',
		slugs: ['architecture/backend-framework', 'frontend/frontend-framework', 'api/idempotency', 'data/orm', 'api/versioning', 'middleware/redis', 'middleware/background-jobs', 'middleware/object-storage', 'performance/caching', 'ops/containers', 'architecture/layered-architecture', 'data/database-choice', 'ops/config-environments', 'ops/testing-strategy', 'api/error-handling'] },
	{ key: 'admin', name: '内部管理系统', icon: '🗂️', desc: '员工使用,权限和审计重要', base: 'required',
		slugs: ['architecture/backend-framework', 'frontend/frontend-framework', 'security/rbac', 'security/audit-log', 'data/orm', 'architecture/layered-architecture', 'ops/containers', 'data/database-choice', 'ops/config-environments', 'ops/testing-strategy', 'api/error-handling'] },
	{ key: 'shop', name: '电商 / 订单支付', icon: '🛒', desc: '涉及钱,不能丢单、不能重复扣款', base: 'required',
		slugs: ['architecture/backend-framework', 'frontend/frontend-framework', 'api/idempotency', 'api/timeouts-retries', 'data/indexing', 'api/versioning', 'security/rbac', 'security/audit-log', 'middleware/message-queue', 'middleware/redis', 'middleware/background-jobs', 'middleware/object-storage', 'performance/caching', 'data/orm', 'architecture/layered-architecture', 'ops/containers', 'ops/deployment-strategies', 'data/database-choice', 'ops/config-environments', 'ops/testing-strategy', 'api/error-handling'] },
];
