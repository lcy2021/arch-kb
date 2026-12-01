// English overlay for src/data/rules.ts (same keys, same item count and order).
export const en: Record<string, string[]> = {
	'frontend/frontend-framework': [
		'Use only the chosen frontend framework; do not mix in a second UI framework or introduce another build tool.',
		'No secrets or server-side credentials may appear in the browser; only variables explicitly marked public may reach frontend code.',
	],
	'architecture/backend-framework': [
		'Use only the chosen backend framework; new features must follow its idiomatic directory and routing conventions, not a homemade scheme.',
		'Framework/runtime upgrades must be committed separately, not mixed with feature changes.',
	],

	'performance/cdn': [
		'Static asset filenames must include a content hash and use long cache lifetimes; HTML and APIs carrying user data must not be cached by the CDN.',
	],
	'middleware/reverse-proxy-gateway': [
		'The app must listen only on an internal port, with all external traffic entering through the reverse proxy/gateway; read the client IP and protocol from proxy forwarding headers, and trust only configured proxies.',
	],
	'security/https-tls': [
		'All external traffic must use HTTPS; cookies must have Secure and HttpOnly; never disable certificate verification in code or configuration.',
	],
	'performance/load-balancing': [
		'App instances must be stateless: never keep the only copy of sessions, uploaded files, or caches in process memory or on local disk.',
	],
	'api/rate-limiting': [
		'Login, sign-up, SMS/email verification code and similar endpoints must have separate, stricter rate limits; when limited, return 429 with Retry-After.',
	],

	'api/rest-design': [
		'Use plural nouns in URLs for resources and HTTP methods for actions; status codes must be accurate (201 for create, 422/400 for validation failure, 401 for unauthenticated, 403 for forbidden).',
		'Keep field naming style consistent across requests/responses for the same kind of resource; do not mix camelCase and snake_case within one API.',
	],
	'api/validation': [
		'Validate all external input (request body, query parameters, path parameters, uploaded files) before it reaches the business layer; reject invalid input outright and do not "try to fix it up".',
		'The server is the source of truth for validation rules; frontend validation is only for user experience and must not replace backend validation.',
	],
	'api/error-handling': [
		'All error responses must use a unified structure (error code + human-readable message + request ID); never return stack traces, SQL, or internal paths to clients.',
		'Handle unexpected exceptions in one global exception handler that logs them and returns 500; do not swallow exceptions in business code.',
	],
	'api/idempotency': [
		'POST requests with side effects (placing orders, payments, transfers, sending messages) must support Idempotency-Key, backed by a database unique constraint; in-memory checks alone are not enough.',
		'Return the result of the first processing for a repeated request instead of an error.',
	],
	'api/pagination': [
		'All list endpoints must be paginated with a maximum page size; never return unbounded full datasets.',
		'Pagination must use a deterministic sort order (such as id); otherwise paging will duplicate or skip rows.',
	],
	'api/versioning': [
		'For public APIs, only add fields, never remove them or change their meaning; breaking changes must ship as a new version, and old versions must keep a clear sunset period.',
	],
	'api/timeouts-retries': [
		'Every outbound call (HTTP, database, cache, queue) must set an explicit timeout; never rely on a default of "wait forever".',
		'Retry only idempotent operations, using exponential backoff with jitter and a maximum attempt count; non-idempotent operations must never be retried automatically.',
	],
	'middleware/realtime': [
		'Authenticate when a realtime connection is established, and check the current user\'s permission on the channel/resource for every message.',
		'Clients must be able to reconnect after a disconnect and re-fetch missed data; never assume a push is always delivered.',
	],

	'security/authn-authz': [
		'Every endpoint requires login by default; public endpoints must be explicitly allowlisted. Perform permission checks on the server; never rely on hiding buttons in the frontend alone.',
		'When accessing a resource, verify it belongs to the current user (or the current user has permission); never trust an ID sent by the client alone.',
	],
	'security/password-hashing': [
		'Store passwords only with a dedicated slow hashing algorithm (argon2id / bcrypt / scrypt); never use MD5, SHA-family hashes, reversible encryption, or plaintext.',
		'Passwords and hash values must never appear in logs, error messages, or API responses.',
	],
	'security/jwt-session': [
		'Tokens must have a short lifetime, with renewal and revocation designed in; the server must verify the signature, expiry, and issuer, and must never accept alg=none.',
		'Store tokens in HttpOnly cookies; avoid localStorage.',
	],
	'security/oauth-sso': [
		'Third-party login must validate the state parameter and a callback URL allowlist; use the authorization code flow, not the deprecated implicit flow.',
		'Use the stable user ID returned by the third party as the account linking key; never merge accounts directly by email.',
	],
	'security/rbac': [
		'Route all permission decisions through a single central authorization layer that checks "role → permission"; never scatter hardcoded checks like if (role == "admin") in business code.',
		'Deny by default: any permission not explicitly granted is treated as not granted.',
	],
	'security/web-attacks': [
		'Always use parameterized queries or the ORM for database access; never build SQL by string concatenation.',
		'User content rendered into pages must be escaped; with cookie sessions, write operations must have CSRF protection; server-initiated requests must not reach user-controlled internal addresses (SSRF).',
	],
	'security/secrets-management': [
		'Never put secrets, tokens, or database passwords in code, test data, or commit history; read them only from environment variables or a secrets manager, and provide a .env.example (with no real values).',
		'When a secret leaks, rotate it first, then clean up the history.',
	],
	'security/audit-log': [
		'Sensitive operations such as login, permission changes, deletion, export, and payment must write an audit log (who, when, on what, what was done, from which IP).',
		'Audit logs are append-only; the application account must not have permission to modify or delete them.',
	],

	'architecture/monolith-vs-microservices': [
		'Default to a monolith organized into directories by business module; do not split into services without a clear scaling need.',
		'Modules may call each other only through their public interfaces; never read or write another module\'s database tables directly.',
	],
	'architecture/layered-architecture': [
		'The dependency direction is fixed: interface layer (Controller/routes) → business layer (Service) → data layer (Repository). Never depend in reverse or skip layers.',
		'The interface layer only parses parameters and returns results; business rules belong in the business layer; database access appears only in the data layer.',
		'The business layer must not depend on HTTP request/response objects.',
	],
	'architecture/twelve-factor': [
		'All configuration must come from environment variables, with no per-environment if branches in code; write logs to standard output; processes must be killable and restartable at any time.',
	],

	'middleware/message-queue': [
		'Message consumers must be idempotent (processing the same message twice gives the same result), with a retry limit and a dead-letter queue.',
		'Message bodies carry only necessary IDs and event information, not large objects; message formats must carry a version number.',
	],
	'middleware/outbox-pattern': [
		'"Update the database + send a message" must first write to an outbox table in the same transaction, then be delivered by a separate process; never send the message directly after the transaction commits.',
	],
	'middleware/background-jobs': [
		'Work that is slow, deferrable, or needs retry on failure (sending email, exports, third-party calls) must go into background jobs and must not block request threads.',
		'Jobs must be idempotent and record status and failure reasons; pass only IDs in job arguments, not whole objects.',
	],
	'middleware/redis': [
		'Redis may hold only data that is losable/rebuildable (caches, rate-limit counters, short-lived sessions); it must never be the sole source of truth.',
		'All keys must have a consistent prefix and an expiry; never use full-scan commands such as KEYS in production code.',
	],
	'performance/caching': [
		'Cache only read-heavy, write-light data; writes must also handle cache invalidation, and every cache entry must have an expiry.',
		'Cache keys must include every dimension that affects the result (user, language, version) to avoid data mix-ups; the app must fall back to the data source when the cache is unavailable.',
	],
	'middleware/search-engine': [
		'The search engine is only a derived copy of the database: the database is the source of truth, index updates happen synchronously or asynchronously on write, and a script for a full index rebuild must be provided.',
	],
	'middleware/object-storage': [
		'Files must not be stored on application server disks or in the database; the database stores only object keys and metadata.',
		'Prefer presigned URLs for uploads and downloads, and validate type and size on upload; buckets must be private by default.',
	],

	'data/database-choice': [
		'Use only the chosen database as the primary data source; do not introduce a second kind of database ad hoc for a single feature.',
	],
	'data/orm': [
		'All schema changes must go through migration files; never edit production tables by hand; watch for N+1 in ORM queries and use eager loading/batch queries for list queries.',
		'Complex reporting queries may use raw SQL, but it must be parameterized and live in the data layer.',
	],
	'data/migrations': [
		'Every schema change must add a new migration file committed to the repository; never modify a migration that has already been released.',
		'Break destructive changes (dropping columns, changing types) into multiple release steps: add the new, then migrate the data, and finally drop the old.',
	],
	'data/indexing': [
		'Evaluate indexes for new query conditions, sort fields, and foreign keys; check slow queries with EXPLAIN before release; never allow unindexed full table scans on large tables.',
	],
	'data/transactions': [
		'Multi-step writes that must "all succeed or all fail" must run in a single transaction; make no network calls inside a transaction, and keep transactions as short as possible.',
		'Concurrent modification of the same data (inventory, balances) must use row locks, optimistic-lock version numbers, or atomic updates; never "read then write".',
	],
	'data/connection-pool': [
		'Always use a connection pool with a maximum size and an acquire timeout; connections must be returned after use and never held long-term outside a request.',
	],
	'data/backup-recovery': [
		'Provide executable backup and restore scripts and document the restore steps; backups must be restore-tested regularly, otherwise they are considered invalid.',
	],
	'data/read-write-split': [
		'With read/write splitting, scenarios that must "read immediately after writing" must read from the primary; only other reads may go to replicas.',
	],
	'data/sharding': [
		'Once a shard key is chosen, it must not be changed casually; cross-shard queries and transactions must be designed explicitly and never assumed to work by default.',
	],

	'ops/logging': [
		'Use structured logging with a request ID; log at appropriate levels, and never use print/Console.WriteLine in place of logging.',
		'Passwords, tokens, full ID numbers, and bank card numbers must never appear in logs.',
	],
	'ops/metrics-monitoring': [
		'Every external endpoint must expose at least request count, error rate, and latency metrics; when adding a key business flow, add business metrics at the same time.',
	],
	'ops/tracing': [
		'The request ID/trace ID must propagate through all outbound calls and background jobs and must never be lost midway.',
	],
	'ops/health-check': [
		'Provide two separate endpoints, a liveness check (is the process up) and a readiness check (are dependencies available); health check endpoints must not require login and must not do heavy work.',
	],
	'ops/error-tracking': [
		'Unhandled exceptions must be reported to the error tracking platform with the version and request ID, and scrubbed of sensitive data before reporting.',
	],
	'ops/containers': [
		'Images must use a pinned base image version, run as a non-root user, and never bake secrets into the image; builds must be reproducible.',
	],
	'ops/ci-cd': [
		'Every commit must automatically run build, tests, and static checks; a failing check must block merging or deployment.',
		'The deployment process must be completable by the pipeline in one step; never depend on manually editing files on servers.',
	],
	'ops/deployment-strategies': [
		'Every release must be rollbackable to the previous version; database changes must be compatible with both the old and new versions of the code running at the same time.',
	],
	'ops/config-environments': [
		'Development, testing, and production use the same code with different configuration; validate required configuration at startup and exit immediately with an error if any is missing.',
	],
	'ops/testing-strategy': [
		'New business logic must come with tests; when fixing a bug, first write a failing test that reproduces it.',
		'Core business flows (login, payment, permissions) must have integration tests; tests must not depend on real external services or execution order.',
	],
};
