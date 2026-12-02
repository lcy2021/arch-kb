// 后端语言注册表:新增语言只需在这里加一项(并在 components/ 里补该语言的框架与组件),
// 生成逻辑(pack.ts)、页面(Builder.astro)、词条表格都从这里读取,不再硬编码语言分支。
// 版本核对:2026-12-01(来源 endoflife.date / blog.rust-lang.org)
//   .NET 10 为 LTS,.NET 11 非 LTS;Python 3.14 稳定,3.15 于 2026-10 发布;
//   Node.js 24 与 26 均为 LTS(26 自 2026-10-28 起);Rust 1.100 为当前稳定版(1.99 仍常用);
//   Go 1.27(2026-08)与 1.26 受支持。

export type LangId = 'py' | 'cs' | 'rs' | 'go' | 'ts';

export interface VersionChoice {
	id: string;
	name: string;
	/** 一句话说明 */
	note: string;
	/** 写进提示词的描述 */
	prompt: string;
}

export interface Gate {
	name: string;
	/** 本地 / AGENTS.md 用的跨平台 CLI 命令 */
	cmd: string;
	/** 仅 CI(ubuntu shell)使用;缺省则用 cmd */
	ciCmd?: string;
}

export interface ArchGate {
	/** 仅这些后端框架适用;不填表示不限 */
	fws?: string[];
	gate: Gate;
	/** 需要一并生成的配置文件(相对后端目录) */
	file?: { path: string; text: string };
}

export interface Language {
	id: LangId;
	name: string;
	/** 页面上的短标签 */
	short: string;
	/** 卡片图标里的 2 字符标记 */
	glyph: string;
	/** 词条 frontmatter.impl 里对应的键 */
	implKey: 'csharp' | 'python' | 'typescript' | 'rust' | 'go';
	/** 一句话取舍说明,显示在语言选择卡片上 */
	blurb: string;
	versions: { items: VersionChoice[]; default: string };
	/** 写进 AGENTS.md 的工具链说明 */
	toolchain: string;
	install: string;
	/** 默认启动命令;按框架不同可在 runByFw 覆盖 */
	run: string;
	runByFw?: Record<string, string>;
	/** 验证门禁(在项目目录下依次执行) */
	gates: Gate[];
	/** 分层依赖的机器检查(可选) */
	archGate?: ArchGate;
	/** 无自动检查时,写进 AGENTS.md 的指引 */
	archNote?: string;
	/** 分层目录约定 */
	layering: { default: string; byFw?: Record<string, string> };
	/** CI:setup 步骤(yaml,已含 6 空格缩进);extra 为需要额外安装的工具步骤 */
	ci: { setup: string[]; install?: string; extra?: string[] };
	/** 写进 AGENTS.md「代码规范」的语言级规则:祈使句,可在 review 中检查 */
	rules: string[];
	/** 附在命令区后的补充说明 */
	notes?: string[];
}

export const languages: Language[] = [
	{
		id: 'py',
		name: 'Python',
		short: 'Python',
		glyph: 'Py',
		implKey: 'python',
		blurb: '开发快、生态广,AI 与数据场景首选;类型靠工具补齐。',
		versions: {
			default: 'py314',
			items: [
				{ id: 'py314', name: 'Python 3.14(默认)', note: '当前成熟稳定版', prompt: 'Python 3.14' },
				{ id: 'py313', name: 'Python 3.13', note: '更保守,第三方库兼容性最稳', prompt: 'Python 3.13' },
				{ id: 'py315', name: 'Python 3.15(刚发布)', note: '最新,部分库可能还没跟上', prompt: 'Python 3.15' },
			],
		},
		toolchain: 'uv(依赖与虚拟环境)、ruff(lint 与格式)、mypy(类型)、pytest(测试)',
		install: 'uv sync',
		run: '',
		runByFw: { fastapi: 'uv run fastapi dev', django: 'uv run python manage.py runserver', flask: 'uv run flask run --debug' },
		gates: [
			{ name: 'lint', cmd: 'uv run ruff check .' },
			{ name: '格式', cmd: 'uv run ruff format --check .' },
			{ name: '类型检查', cmd: 'uv run mypy .' },
			{ name: '测试', cmd: 'uv run pytest' },
			{ name: '依赖漏洞', cmd: 'uvx pip-audit' },
		],
		archGate: {
			fws: ['fastapi', 'flask'],
			gate: { name: '分层依赖检查', cmd: 'uv run lint-imports' },
			file: {
				path: '.importlinter',
				text: ['[importlinter]', 'root_package = app', '', '[importlinter:contract:layers]', 'name = 分层依赖:api → services → repositories', 'type = layers', 'layers =', '    app.api', '    app.services', '    app.repositories', ''].join('\n'),
			},
		},
		archNote: 'Django 项目用 import-linter 约束各 app 之间的依赖方向(uv add --dev import-linter),并纳入 CI。',
		layering: {
			default: '后端分层目录:`app/api`(路由)→ `app/services`(业务)→ `app/repositories`(数据访问),依赖只能自上而下。',
			byFw: { django: '后端分层:每个 Django app 内 `views`(接口层)→ `services.py`(业务层)→ `models` / `selectors.py`(数据层)。' },
		},
		ci: { setup: ['      - uses: astral-sh/setup-uv@v6'], install: 'uv sync' },
		rules: [
			'公开函数与模块边界必须有类型注解,mypy 通过;不要用 # type: ignore 掩盖问题,确需使用时写明原因。',
			'禁止裸 except 与吞异常:捕获具体异常,并记录日志或重新抛出。',
			'不要使用可变默认参数;所有外部 I/O 调用显式设置超时。',
		],
	},
	{
		id: 'cs',
		name: 'C#',
		short: 'C#',
		glyph: 'C#',
		implKey: 'csharp',
		blurb: '强类型、工具链完整;企业场景强,Linux 部署也成熟。',
		versions: {
			default: 'net10',
			items: [
				{ id: 'net10', name: '.NET 10(LTS,默认)', note: '长期支持版,推荐用于新项目', prompt: '.NET 10(LTS)' },
				{ id: 'net11', name: '.NET 11(最新,非 LTS)', note: '刚发布,支持期较短,想尝鲜再选', prompt: '.NET 11' },
			],
		},
		toolchain: 'dotnet CLI、dotnet format、xUnit 风格测试',
		install: 'dotnet restore',
		run: 'dotnet run',
		gates: [
			{ name: '格式', cmd: 'dotnet format --verify-no-changes' },
			{ name: '构建(警告即错误)', cmd: 'dotnet build -warnaserror' },
			{ name: '测试', cmd: 'dotnet test' },
			{ name: '依赖漏洞', cmd: 'dotnet list package --vulnerable --include-transitive' },
		],
		archNote: '分层规则必须有对应的架构测试(NetArchTest 或 ArchUnitNET),纳入 `dotnet test`。',
		layering: { default: '后端分层目录:`Api`(端点/控制器)→ `Services`(业务)→ `Data`(仓储/DbContext),依赖只能自上而下。' },
		ci: { setup: ['      - uses: actions/setup-dotnet@v4', '        with:', '          dotnet-version: 10.0.x'], install: 'dotnet restore' },
		rules: [
			'启用 Nullable 并把警告当作错误;不得用 ! 压制空引用警告而不说明原因。',
			'异步方法一路 async/await,禁止 .Result / .Wait() 阻塞;向下传递 CancellationToken。',
			'HttpClient、DbContext 等资源通过依赖注入管理生命周期,不要手动 new。',
		],
	},
	{
		id: 'rs',
		name: 'Rust',
		short: 'Rust',
		glyph: 'Rs',
		implKey: 'rust',
		blurb: '内存安全与高性能;编译期约束强,适合基础设施与高并发服务。',
		versions: {
			default: 'rust1100',
			items: [
				{ id: 'rust1100', name: 'Rust 1.100(默认)', note: '当前稳定版', prompt: 'Rust 1.100(stable)' },
				{ id: 'rust199', name: 'Rust 1.99', note: '上一版,部分依赖 MSRV 仍停在此', prompt: 'Rust 1.99(stable)' },
			],
		},
		toolchain: 'rustup(stable)、cargo、rustfmt、clippy、cargo test、cargo audit(需先 cargo install cargo-audit --locked)',
		install: 'cargo fetch',
		run: 'cargo run',
		gates: [
			{ name: '格式', cmd: 'cargo fmt --check' },
			{ name: 'lint', cmd: 'cargo clippy --all-targets -- -D warnings' },
			{ name: '测试', cmd: 'cargo test' },
			{ name: '构建', cmd: 'cargo build --locked' },
			{ name: '依赖漏洞', cmd: 'cargo audit' },
		],
		archNote: '分层规则用 crate / 模块可见性(pub(crate))固化,禁止业务层依赖 HTTP 类型;可在 CI 用 cargo-modules 或自定义脚本检查 import 方向。',
		layering: { default: '后端分层目录:`src/http`(路由/提取器)→ `src/services`(业务)→ `src/store`(数据访问),依赖只能自上而下;入口在 `src/main.rs` 或 `src/bin`。' },
		ci: {
			setup: ['      - uses: dtolnay/rust-toolchain@stable', '        with:', '          components: rustfmt, clippy'],
			install: 'cargo fetch --locked',
			extra: ['      - run: cargo install cargo-audit --locked'],
		},
		rules: [
			'请求路径与库代码禁止 unwrap / expect;用 Result 与 ? 传递错误,对外错误类型实现 IntoResponse 或等价映射。',
			'跨 await 的持锁要短;共享状态用 Arc + 合适同步原语,避免在持锁时做 I/O。',
			'所有对外 I/O(HTTP、数据库、消息队列)必须设置超时与取消;不要在异步代码里阻塞标准库同步锁过久。',
		],
	},
	{
		id: 'go',
		name: 'Go',
		short: 'Go',
		glyph: 'Go',
		implKey: 'go',
		blurb: '单二进制部署、并发友好;生态偏自己组装。',
		versions: {
			default: 'go127',
			items: [
				{ id: 'go127', name: 'Go 1.27(默认)', note: '当前最新稳定版', prompt: 'Go 1.27' },
				{ id: 'go126', name: 'Go 1.26', note: '上一版,仍受支持', prompt: 'Go 1.26' },
			],
		},
		toolchain: 'go 工具链(modules)、gofmt、golangci-lint、go test(带 -race)、govulncheck',
		install: 'go mod download',
		run: 'go run ./cmd/server',
		gates: [
			// cmd 跨平台(输出须为空);ciCmd 在 ubuntu 上非空则失败
			{ name: '格式(输出须为空)', cmd: 'gofmt -l .', ciCmd: 'test -z "$(gofmt -l .)"' },
			{ name: 'vet', cmd: 'go vet ./...' },
			{ name: 'lint', cmd: 'golangci-lint run' },
			{ name: '测试(含竞态检测)', cmd: 'go test -race ./...' },
			{ name: '构建', cmd: 'go build ./...' },
			{ name: '依赖漏洞', cmd: 'govulncheck ./...' },
		],
		archNote: '分层规则用 internal/ 包可见性加 golangci-lint 的 depguard 规则固化,并纳入 CI。',
		layering: { default: '后端分层目录:`internal/httpapi`(handler)→ `internal/service`(业务)→ `internal/store`(数据访问),依赖只能自上而下;入口在 `cmd/server`。' },
		ci: {
			setup: ['      - uses: actions/setup-go@v5', '        with:', '          go-version: stable'],
			install: 'go mod download',
			extra: ['      - run: go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@latest', '      - run: go install golang.org/x/vuln/cmd/govulncheck@latest'],
		},
		rules: [
			'所有可能失败的调用必须检查 error,并用 %w 包装上下文;禁止用 _ 丢弃 error。',
			'涉及 I/O 的函数第一个参数是 context.Context,并向下传递取消与超时;不要在请求链路里使用 context.Background()。',
			'启动的 goroutine 必须有明确的退出方式与错误回传;共享状态用锁或 channel,测试开启 -race。',
		],
	},
	{
		id: 'ts',
		name: 'TypeScript',
		short: 'TypeScript',
		glyph: 'TS',
		implKey: 'typescript',
		blurb: '前后端同一门语言,可全栈;需 strict 与运行时校验。',
		versions: {
			default: 'node24',
			items: [
				{ id: 'node24', name: 'Node.js 24(LTS,默认)', note: 'LTS,生态兼容最稳', prompt: 'TypeScript(strict 模式),Node.js 24(LTS)' },
				{ id: 'node26', name: 'Node.js 26(LTS,2026-10 起)', note: '刚进入 LTS,部分依赖可能未跟上', prompt: 'TypeScript(strict 模式),Node.js 26(LTS)' },
			],
		},
		toolchain: 'Node.js + npm、TypeScript(strict)、ESLint(含 typescript-eslint)、Prettier、Vitest',
		install: 'npm install',
		run: 'npm run dev',
		gates: [
			{ name: 'lint', cmd: 'npm run lint --if-present' },
			{ name: '类型检查', cmd: 'npx tsc --noEmit' },
			{ name: '测试', cmd: 'npm test --if-present' },
			{ name: '构建', cmd: 'npm run build --if-present' },
			{ name: '依赖漏洞', cmd: 'npm audit --audit-level=high' },
		],
		archNote: '分层规则用 dependency-cruiser(或 ESLint 的 import 边界规则)固化,并纳入 lint 与 CI。',
		layering: {
			default: '后端分层目录:`src/routes`(路由/控制器)→ `src/services`(业务)→ `src/repositories`(数据访问),依赖只能自上而下。',
			byFw: {
				'nextjs-fullstack': '分层目录:`src/app`(路由与页面,仅入口)→ `src/server/services`(业务)→ `src/server/repositories`(数据访问),依赖只能自上而下;`src/server` 只能在服务端导入。',
				'nuxt-fullstack': '分层目录:`server/api`(入口)→ `server/services`(业务)→ `server/repositories`(数据访问),依赖只能自上而下。',
			},
		},
		ci: { setup: ['      - uses: actions/setup-node@v4', '        with:', '          node-version: lts/*'], install: 'npm ci' },
		rules: [
			'tsconfig 启用 strict;禁止用 any 与 @ts-ignore 绕过类型,确需时用 unknown 加类型收窄,或写明原因的 @ts-expect-error。',
			'所有外部输入(请求、环境变量、第三方响应)在边界处用运行时 schema(如 zod)校验,不能只靠类型断言。',
			'Promise 必须被 await 或显式处理,开启 no-floating-promises;锁文件(package-lock.json)必须提交。',
		],
	},
];

export const langById = Object.fromEntries(languages.map((l) => [l.id, l])) as Record<LangId, Language>;
export const DEFAULT_LANG: LangId = 'py';
