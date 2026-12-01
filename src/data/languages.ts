// 后端语言注册表:新增语言只需在这里加一项(并在 components/ 里补该语言的框架与组件),
// 生成逻辑(pack.ts)、页面(Builder.astro)、词条表格都从这里读取,不再硬编码语言分支。
// 版本核对:2026-12-01(来源 endoflife.date)
//   .NET 10 为 LTS,.NET 11 非 LTS;Python 3.14 稳定,3.15 于 2026-10 发布;
//   Node.js 24 与 26 均为 LTS(26 自 2026-10-28 起);Java 25 为 LTS(21 仍受支持);
//   Go 1.27(2026-08)与 1.26 受支持;Spring Boot 4.1 为当前稳定线。

export type LangId = 'py' | 'cs' | 'ts' | 'java' | 'go';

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
	cmd: string;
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
	implKey: 'csharp' | 'python' | 'typescript' | 'java' | 'go';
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
		blurb: '生态广、开发快,AI 与数据场景首选;类型靠 mypy 补齐,CPU 密集场景要另想办法。',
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
		blurb: '强类型、性能好、工具链完整;企业与 Windows 生态强,Linux 部署同样成熟。',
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
		id: 'ts',
		name: 'TypeScript',
		short: 'TypeScript',
		glyph: 'TS',
		implKey: 'typescript',
		blurb: '前后端同一门语言,Next.js 等可全栈;类型要靠 strict 与运行时校验兜底,依赖生态变化快。',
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
	{
		id: 'java',
		name: 'Java',
		short: 'Java',
		glyph: 'Jv',
		implKey: 'java',
		blurb: '企业级后端的事实标准,生态与人才最丰富;样板多、启动与内存开销较大。',
		versions: {
			default: 'java25',
			items: [
				{ id: 'java25', name: 'Java 25(LTS,默认)', note: '当前 LTS,推荐用于新项目', prompt: 'Java 25(LTS)' },
				{ id: 'java21', name: 'Java 21(LTS)', note: '上一代 LTS,更保守,框架兼容性最稳', prompt: 'Java 21(LTS)' },
			],
		},
		toolchain: 'Maven Wrapper(./mvnw)、JUnit 5、Spotless(格式)',
		install: './mvnw -q -DskipTests compile',
		run: './mvnw spring-boot:run',
		runByFw: { 'spring-boot': './mvnw spring-boot:run', quarkus: './mvnw quarkus:dev' },
		gates: [
			{ name: '格式', cmd: './mvnw -q spotless:check' },
			{ name: '构建与测试', cmd: './mvnw -q verify' },
		],
		archNote: '分层规则用 ArchUnit 写成测试,纳入 `./mvnw verify`。依赖漏洞用 Dependabot 或在 CI 加 OWASP Dependency-Check(需配置 NVD API key)。',
		layering: { default: '后端分层包:`web`(Controller)→ `service`(业务)→ `repository`(数据访问),依赖只能自上而下。' },
		ci: { setup: ['      - uses: actions/setup-java@v4', '        with:', '          distribution: temurin', "          java-version: '25'"] },
		rules: [
			'使用构造器注入,禁止字段注入(@Autowired 字段);对象尽量不可变。',
			'事务边界放在业务层(@Transactional),不要放在 Controller;循环里禁止触发懒加载(N+1),用 fetch join 或批量查询。',
			'不要把实体直接暴露为接口响应,使用 DTO;禁止捕获 Exception/Throwable 后吞掉。',
		],
	},
	{
		id: 'go',
		name: 'Go',
		short: 'Go',
		glyph: 'Go',
		implKey: 'go',
		blurb: '部署简单(单个二进制)、并发友好、标准库强;生态偏"自己组装",业务建模表达力一般。',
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
			{ name: '格式', cmd: 'test -z "$(gofmt -l .)"' },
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
];

export const langById = Object.fromEntries(languages.map((l) => [l.id, l])) as Record<LangId, Language>;
export const DEFAULT_LANG: LangId = 'py';
