// English overlay for src/data/languages.ts (see merge rules in src/i18n/data.ts).
export const en: Record<'py' | 'cs' | 'ts' | 'java' | 'go', any> = {
	py: {
		blurb: 'Broad ecosystem and fast to build; the first choice for AI and data work. Types rely on mypy, and CPU-bound workloads need another approach.',
		versions: {
			items: [
				{ id: 'py314', name: 'Python 3.14 (default)', note: 'Current mature, stable release' },
				{ id: 'py313', name: 'Python 3.13', note: 'More conservative; the most stable third-party library compatibility' },
				{ id: 'py315', name: 'Python 3.15 (just released)', note: 'Newest; some libraries may not have caught up yet' },
			],
		},
		toolchain: 'uv (dependencies and virtual environments), ruff (lint and formatting), mypy (types), pytest (tests)',
		gates: [
			{ name: 'lint', cmd: 'uv run ruff check .' },
			{ name: 'format', cmd: 'uv run ruff format --check .' },
			{ name: 'type check', cmd: 'uv run mypy .' },
			{ name: 'tests', cmd: 'uv run pytest' },
			{ name: 'dependency vulnerabilities', cmd: 'uvx pip-audit' },
		],
		archGate: {
			gate: { name: 'layer dependency check' },
			file: {
				path: '.importlinter',
				text: ['[importlinter]', 'root_package = app', '', '[importlinter:contract:layers]', 'name = Layer dependencies: api → services → repositories', 'type = layers', 'layers =', '    app.api', '    app.services', '    app.repositories', ''].join('\n'),
			},
		},
		archNote: 'For Django projects, use import-linter to constrain the dependency direction between apps (uv add --dev import-linter), and run it in CI.',
		layering: {
			default: 'Backend layer directories: `app/api` (routes) → `app/services` (business logic) → `app/repositories` (data access). Dependencies may only point downward.',
			byFw: { django: 'Backend layers: within each Django app, `views` (API layer) → `services.py` (business layer) → `models` / `selectors.py` (data layer).' },
		},
		rules: [
			'Public functions and module boundaries must have type annotations and pass mypy; do not hide problems with # type: ignore, and when it is truly necessary, state the reason.',
			'Never use a bare except or swallow exceptions: catch specific exceptions, and log them or re-raise.',
			'Do not use mutable default arguments; set an explicit timeout on every external I/O call.',
		],
	},
	cs: {
		blurb: 'Strongly typed, fast, with a complete toolchain; strong in enterprise and Windows ecosystems, and Linux deployment is just as mature.',
		versions: {
			items: [
				{ id: 'net10', name: '.NET 10 (LTS, default)', note: 'Long-term support release; recommended for new projects' },
				{ id: 'net11', name: '.NET 11 (latest, non-LTS)', note: 'Just released with a shorter support window; choose it only if you want the newest' },
			],
		},
		toolchain: 'dotnet CLI, dotnet format, xUnit-style tests',
		gates: [
			{ name: 'format', cmd: 'dotnet format --verify-no-changes' },
			{ name: 'build (warnings as errors)', cmd: 'dotnet build -warnaserror' },
			{ name: 'tests', cmd: 'dotnet test' },
			{ name: 'dependency vulnerabilities', cmd: 'dotnet list package --vulnerable --include-transitive' },
		],
		archNote: 'Layering rules must be backed by architecture tests (NetArchTest or ArchUnitNET) that run as part of `dotnet test`.',
		layering: { default: 'Backend layer directories: `Api` (endpoints/controllers) → `Services` (business logic) → `Data` (repositories/DbContext). Dependencies may only point downward.' },
		rules: [
			'Enable Nullable and treat warnings as errors; do not suppress nullable warnings with ! without explaining why.',
			'Use async/await all the way through async methods; never block with .Result / .Wait(); pass CancellationToken down the call chain.',
			'Manage the lifetime of HttpClient, DbContext and similar resources through dependency injection; do not instantiate them manually with new.',
		],
	},
	ts: {
		blurb: 'One language for frontend and backend, and Next.js and similar frameworks can do full-stack; types need strict mode plus runtime validation as a safety net, and the dependency ecosystem changes fast.',
		versions: {
			items: [
				{ id: 'node24', name: 'Node.js 24 (LTS, default)', note: 'LTS; the most stable ecosystem compatibility', prompt: 'TypeScript (strict mode), Node.js 24 (LTS)' },
				{ id: 'node26', name: 'Node.js 26 (LTS, since 2026-10)', note: 'Just entered LTS; some dependencies may not have caught up yet', prompt: 'TypeScript (strict mode), Node.js 26 (LTS)' },
			],
		},
		toolchain: 'Node.js + npm, TypeScript (strict), ESLint (with typescript-eslint), Prettier, Vitest',
		gates: [
			{ name: 'lint', cmd: 'npm run lint --if-present' },
			{ name: 'type check', cmd: 'npx tsc --noEmit' },
			{ name: 'tests', cmd: 'npm test --if-present' },
			{ name: 'build', cmd: 'npm run build --if-present' },
			{ name: 'dependency vulnerabilities', cmd: 'npm audit --audit-level=high' },
		],
		archNote: 'Enforce layering rules with dependency-cruiser (or ESLint import boundary rules), and run them in lint and CI.',
		layering: {
			default: 'Backend layer directories: `src/routes` (routes/controllers) → `src/services` (business logic) → `src/repositories` (data access). Dependencies may only point downward.',
			byFw: {
				'nextjs-fullstack': 'Layer directories: `src/app` (routes and pages, entry points only) → `src/server/services` (business logic) → `src/server/repositories` (data access). Dependencies may only point downward; `src/server` may only be imported on the server.',
				'nuxt-fullstack': 'Layer directories: `server/api` (entry points) → `server/services` (business logic) → `server/repositories` (data access). Dependencies may only point downward.',
			},
		},
		rules: [
			'Enable strict in tsconfig; never bypass types with any or @ts-ignore. When truly necessary, use unknown with type narrowing, or @ts-expect-error with a stated reason.',
			'Validate all external input (requests, environment variables, third-party responses) at the boundary with a runtime schema (such as zod); type assertions alone are not enough.',
			'Every Promise must be awaited or explicitly handled, with no-floating-promises enabled; the lockfile (package-lock.json) must be committed.',
		],
	},
	java: {
		blurb: 'The de facto standard for enterprise backends, with the richest ecosystem and talent pool; lots of boilerplate, and higher startup time and memory overhead.',
		versions: {
			items: [
				{ id: 'java25', name: 'Java 25 (LTS, default)', note: 'Current LTS; recommended for new projects' },
				{ id: 'java21', name: 'Java 21 (LTS)', note: 'Previous LTS; more conservative, with the most stable framework compatibility' },
			],
		},
		toolchain: 'Maven Wrapper (./mvnw), JUnit 5, Spotless (formatting)',
		gates: [
			{ name: 'format', cmd: './mvnw -q spotless:check' },
			{ name: 'build and tests', cmd: './mvnw -q verify' },
		],
		archNote: 'Write layering rules as ArchUnit tests that run as part of `./mvnw verify`. For dependency vulnerabilities, use Dependabot or add OWASP Dependency-Check to CI (requires an NVD API key).',
		layering: { default: 'Backend layer packages: `web` (Controller) → `service` (business logic) → `repository` (data access). Dependencies may only point downward.' },
		rules: [
			'Use constructor injection; never use field injection (@Autowired fields); prefer immutable objects.',
			'Put transaction boundaries in the business layer (@Transactional), not in Controllers; never trigger lazy loading inside a loop (N+1) — use fetch join or batch queries.',
			'Do not expose entities directly as API responses; use DTOs; never catch Exception/Throwable and swallow it.',
		],
	},
	go: {
		blurb: 'Simple deployment (a single binary), concurrency-friendly, strong standard library; the ecosystem leans toward "assemble it yourself", and expressiveness for business modeling is average.',
		versions: {
			items: [
				{ id: 'go127', name: 'Go 1.27 (default)', note: 'Current latest stable release' },
				{ id: 'go126', name: 'Go 1.26', note: 'Previous release, still supported' },
			],
		},
		toolchain: 'go toolchain (modules), gofmt, golangci-lint, go test (with -race), govulncheck',
		gates: [
			{ name: 'format', cmd: 'test -z "$(gofmt -l .)"' },
			{ name: 'vet', cmd: 'go vet ./...' },
			{ name: 'lint', cmd: 'golangci-lint run' },
			{ name: 'tests (with race detector)', cmd: 'go test -race ./...' },
			{ name: 'build', cmd: 'go build ./...' },
			{ name: 'dependency vulnerabilities', cmd: 'govulncheck ./...' },
		],
		archNote: 'Enforce layering rules with internal/ package visibility plus golangci-lint depguard rules, and run them in CI.',
		layering: { default: 'Backend layer directories: `internal/httpapi` (handlers) → `internal/service` (business logic) → `internal/store` (data access). Dependencies may only point downward; the entry point is in `cmd/server`.' },
		rules: [
			'Every call that can fail must have its error checked and wrapped with context using %w; never discard an error with _.',
			'Functions that perform I/O take context.Context as the first parameter and pass cancellation and timeouts downward; do not use context.Background() in the request path.',
			'Every goroutine you start must have a clear exit path and error reporting; guard shared state with locks or channels, and run tests with -race.',
		],
	},
};
