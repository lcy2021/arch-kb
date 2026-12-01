type Lang = 'csharp' | 'python' | 'typescript' | 'java' | 'go';

export const en: Record<
  string,
  {
    title?: string;
    description?: string;
    oneLiner?: string;
    withoutIt?: string;
    impl?: Partial<Record<Lang, { note?: string; lib?: string }>>;
  }
> = {
  // ---------- api ----------
  'api/error-handling': {
    title: 'Unified error format and exception handling',
    description: 'Report errors from every endpoint in one consistent structure (RFC 9457 recommended) and handle exceptions in one global place, so internal details do not leak and callers can handle errors uniformly.',
    oneLiner: 'Return errors in a consistent structure no matter where they occur (RFC 9457 Problem Details recommended), and catch exceptions globally instead of writing ad hoc handling everywhere.',
    withoutIt: 'Some endpoints return plain strings, some return HTML stack traces, and some hide errors inside a 200 response; callers cannot handle errors uniformly, and server internals may even leak to attackers.',
    impl: {
      csharp: { note: 'IExceptionHandler is available since .NET 8' },
      python: { note: 'You need to shape errors into a unified structure yourself' },
    },
  },
  'api/idempotency': {
    title: 'Idempotency',
    description: 'Submitting the same request repeatedly has the same result as submitting it once. Use idempotency keys to prevent duplicate charges and duplicate orders caused by network retries.',
    oneLiner: 'Performing the same operation many times has the same result as performing it once.',
    withoutIt: 'A network blip makes the client retry, and the user is charged twice or the order is created twice.',
    impl: {
      csharp: { lib: 'Custom Idempotency-Key middleware + unique index', note: 'No unified official library; the core is a database unique constraint' },
      python: { lib: 'Custom Idempotency-Key + unique constraint', note: 'Same as above; middleware works in both FastAPI and Django' },
    },
  },
  'api/pagination': {
    title: 'Pagination',
    description: 'Return list data in batches, comparing the trade-offs of offset and cursor pagination, so one request does not return hundreds of thousands of rows and overwhelm the database and mobile clients.',
    oneLiner: 'Do not return all the data at once; return one page at a time and tell the caller how to fetch the next page.',
    withoutIt: 'As data grows, a single list endpoint returns hundreds of thousands of rows: the database slows down, the network is saturated, and mobile clients freeze or run out of memory.',
    impl: {
      csharp: { lib: 'EF Core Skip/Take + custom cursor', note: 'No unified official pagination library; the core is ORDER BY plus a condition' },
      python: { lib: 'FastAPI query parameters / DRF Pagination classes', note: 'DRF ships with LimitOffset and Cursor pagination' },
    },
  },
  'api/rate-limiting': {
    title: 'Rate limiting',
    description: 'Cap the number of requests per user or IP per time window, so crawlers, buggy scripts, and malicious attacks cannot take the service down.',
    oneLiner: 'Set a cap such as "at most N requests per minute" for each user (or IP), and reject anything beyond it.',
    withoutIt: 'A single crawler, a buggy script, or one malicious attack can bring the service down, and every legitimate user suffers with it.',
    impl: {
      csharp: { lib: 'ASP.NET Core built-in RateLimiter middleware', note: 'Built in since .NET 7' },
      python: { note: 'Multi-instance deployments need Redis alongside' },
    },
  },
  'api/rest-design': {
    title: 'REST API design',
    description: 'Use resources, HTTP verbs, and status codes to make APIs predictable and easy to understand.',
    oneLiner: 'Design APIs with a shared convention: nouns for things, verbs for actions, status codes for outcomes, so callers can guess most of it without reading the docs.',
    withoutIt: 'API styles vary wildly (/getUser, /deleteOrder2, returning 200 even on success); the frontend and third parties must rediscover the rules for every endpoint, and errors are hard to trace.',
    impl: {
      csharp: { note: 'Built in; Results helpers return status codes' },
      python: { note: 'FastAPI can generate API docs automatically' },
    },
  },
  'api/timeouts-retries': {
    title: 'Timeouts, retries, and circuit breakers',
    description: 'When calling other services, control how long to wait, how to retry after failure, and when to give up on an unhealthy dependency.',
    oneLiner: 'Set a wait limit on every external call (timeout); retry failures in moderation (retry); and stop calling a dependency for a while when it keeps failing (circuit breaker).',
    withoutIt: 'One slow downstream service leaves every request stuck waiting on it, threads are exhausted, and the whole system collapses in a chain reaction known as an "avalanche".',
    impl: {
      csharp: { lib: 'Microsoft.Extensions.Http.Resilience (based on Polly v8)', note: 'Older projects commonly use Polly directly' },
      python: { lib: 'httpx timeouts + tenacity retries', note: 'No standard library for circuit breakers; third-party libraries such as pybreaker can be used' },
    },
  },
  'api/validation': {
    title: 'Input validation',
    description: 'Check format, range, and length at the first gate where data enters the system, blocking dirty data, oversized input, and injection attacks.',
    oneLiner: 'Check the format, range, and length of all external input (parameters, request bodies, files) first, and reject whatever does not pass.',
    withoutIt: 'Dirty data, oversized content, and maliciously crafted input flow straight into business logic and the database, causing crashes at best and injection attacks and polluted data at worst.',
    impl: {
      csharp: { note: 'Use attributes for simple rules and FluentValidation for complex ones' },
      python: { lib: 'Pydantic (built into FastAPI) / Django Forms, Serializers', note: 'FastAPI automatically returns 422' },
    },
  },
  'api/versioning': {
    title: 'API versioning',
    description: 'Add version numbers (v1, v2) to APIs and release a new version for incompatible changes, so already-released apps and partner systems keep working.',
    oneLiner: 'Label APIs with a version (such as v1, v2) and release a new version for incompatible changes instead of modifying the old one in place.',
    withoutIt: 'You rename one field and every released mobile app (users may not upgrade) and partner system breaks immediately, and you cannot "recall" the old versions in other people\'s hands.',
    impl: {
      csharp: { note: 'Successor to the former Microsoft.AspNetCore.Mvc.Versioning package' },
      python: { lib: 'FastAPI sub-router prefixes / DRF versioning', note: 'In FastAPI, the prefix of an APIRouter is enough' },
    },
  },

  // ---------- architecture ----------
  'architecture/backend-framework': {
    title: 'Backend framework',
    description: 'Pick the backend language first, then the framework. Compares ASP.NET Core, FastAPI, Django, NestJS, Spring Boot, Go, and more, by how many parts you have to add yourself.',
    oneLiner: 'A framework is the "shell" of a backend: it decides how endpoints are written, how the database is connected, and how users log in. Some come fully furnished (Django), others give only the skeleton (Flask).',
    withoutIt: 'Without a specified framework, the AI may choose a different style each time, or even assemble its own "mini framework" that nobody can maintain later and that cannot reuse proven security and performance solutions.',
    impl: {
      csharp: { note: 'Microsoft\'s official framework and the only mainstream choice for .NET' },
      python: { note: 'FastAPI for APIs first; choose Django when you need an admin back office' },
      typescript: { lib: 'Fastify / NestJS / Hono; full-stack: Next.js, Nuxt', note: 'NestJS for team collaboration, Fastify for lightweight APIs' },
      java: { note: 'Spring Boot is the de facto enterprise standard' },
      go: { note: 'Mostly the standard library, with few dependencies' },
    },
  },
  'architecture/layered-architecture': {
    title: 'Layered architecture and dependency injection',
    description: 'Split code into an API layer, a business layer, and a data layer, and decouple them with dependency injection, so a change does not ripple everywhere and testing is easy.',
    oneLiner: 'Divide code by responsibility into layers (API, business, data), each doing only its own job; with dependency injection, whatever a component needs is handed in from outside rather than built by itself.',
    withoutIt: 'Business logic, SQL, and web handling are all mixed in one function, so one change ripples everywhere, tests cannot be written, and swapping the database or payment provider means a major rewrite.',
    impl: {
      csharp: { lib: 'ASP.NET Core built-in dependency injection (Microsoft.Extensions.DependencyInjection)', note: 'Natively supported by the framework, works out of the box' },
      python: { lib: 'FastAPI\'s Depends; Django has no built-in container, so dependencies are usually passed manually', note: 'Third-party DI libraries exist, but most projects do not need them' },
    },
  },
  'architecture/monolith-vs-microservices': {
    title: 'Monolith vs. microservices',
    description: 'Build a well-structured monolith first and split into microservices only when there is a clear need; compares the costs of each in deployment, troubleshooting, and data consistency.',
    oneLiner: 'A monolith puts all features in one program deployed together; microservices split features into many small programs that are deployed independently and talk to each other.',
    withoutIt: 'Splitting into microservices too early drags a small team down with deployment, call-chain debugging, and data consistency; or the monolith becomes a tangled mess nobody dares to touch.',
    impl: {
      csharp: { lib: 'ASP.NET Core (modular monolith); microservices can communicate via gRPC / HTTP' },
      python: { lib: 'FastAPI / Django (modular monolith); microservices can communicate via HTTP / gRPC' },
    },
  },
  'architecture/twelve-factor': {
    title: 'Twelve-factor app',
    description: 'The most important of the twelve factors: keep config outside the code, keep services stateless, and send logs to the output stream, so apps are easy to deploy and scale.',
    oneLiner: 'The twelve-factor app is a checklist of lessons for writing cloud services; the core ideas are config outside the code, stateless services, logs sent to the output stream, and the ability to start and stop at any time.',
    withoutIt: 'The app hardcodes passwords in code, stores uploaded files on the local machine, and writes logs to local files; once you scale to multiple machines or migrate servers, all sorts of strange problems appear.',
    impl: {
      python: { lib: 'os.environ / pydantic-settings; standard library logging', note: 'pydantic-settings is a separate third-party package' },
      csharp: { lib: 'ASP.NET Core configuration system (environment variables) + built-in logging' },
    },
  },

  // ---------- blueprints ----------
  'blueprints/web-app-with-login': {
    title: 'Web app with login',
    description: 'A complete pre-launch architecture checklist covering data, APIs, supporting services, security, performance, and operations.',
  },

  // ---------- data ----------
  'data/backup-recovery': {
    title: 'Backup and recovery',
    description: 'Back up the database regularly and actually rehearse restoring it, so you do not discover there is no usable backup only after an accidental deletion, hardware failure, or ransomware attack.',
    oneLiner: 'Keep a copy of the database on a schedule, and regularly verify that the copy can really be restored.',
    withoutIt: 'After accidental deletion, hardware failure, or ransomware encryption, you find there is no backup, or the backup is corrupt or long out of date, and business data is lost permanently.',
    impl: {
      csharp: { lib: 'Built-in database backup (SQL Server BACKUP / pg_dump, etc.) or automatic backups from a cloud database', note: 'Backups happen at the database layer, independent of the application language' },
      python: { lib: 'pg_dump / mysqldump or automatic cloud database backups, schedulable with scripts', note: 'Also independent of the language' },
    },
  },
  'data/connection-pool': {
    title: 'Connection pooling',
    description: 'A connection pool opens database connections in advance and reuses them, avoiding the slowdown of reconnecting on every request and "too many connections" errors under heavy traffic.',
    oneLiner: 'A connection pool is a set of database connections that are "pre-connected and reused": a request borrows one, then returns it when done, instead of dialing anew every time.',
    withoutIt: 'Every request opens a new database connection, which is slow and resource-hungry; under heavy traffic the connection count exceeds the database limit and all new requests fail with "too many connections".',
    impl: {
      csharp: { lib: 'Built-in ADO.NET connection pool (Npgsql / SqlClient); EF Core\'s AddDbContextPool', note: 'Enabled by default; the focus is using and tuning it correctly' },
      python: { lib: 'SQLAlchemy built-in QueuePool; Django\'s CONN_MAX_AGE', note: 'Django opens a new connection per request by default; configure it for reuse' },
    },
  },
  'data/database-choice': {
    title: 'Relational vs. NoSQL',
    description: 'Start with a relational database and introduce NoSQL only with a clear reason; compares where each kind fits, to avoid extremely costly migrations after a wrong choice.',
    oneLiner: 'Databases fall roughly into two kinds: "relational" ones, like Excel tables with a strict format, and "NoSQL" ones with free-form data optimized for specific scenarios. Most businesses should start with relational.',
    withoutIt: 'You pick an unsuitable database from the start, then find it hard to query "orders linked to users" or build reports, or consistency breaks as data grows, and migration is extremely costly.',
    impl: {
      csharp: { lib: 'EF Core + PostgreSQL / SQL Server; for NoSQL use MongoDB.Driver', note: 'The most mature ecosystem is relational' },
      python: { lib: 'SQLAlchemy / Django ORM + PostgreSQL; for NoSQL use PyMongo', note: 'Also relational first' },
    },
  },
  'data/indexing': {
    title: 'Indexes',
    description: 'Create indexes on commonly queried columns (the database\'s "table of contents") so queries go from scanning the whole table to locating rows directly, and do not get slower as data grows.',
    oneLiner: 'An index is a "table of contents" the database builds for a column, so a lookup jumps straight to the position instead of scanning row by row.',
    withoutIt: 'Everything works fine while data is small, but once it grows to hundreds of thousands or millions of rows, the same query goes from milliseconds to seconds, pages freeze, and database CPU maxes out.',
    impl: {
      csharp: { lib: 'EF Core (HasIndex / [Index] attribute)', note: 'Indexes are created through migrations' },
    },
  },
  'data/migrations': {
    title: 'Database migrations',
    description: 'Manage schema changes with numbered migration scripts that are committed, reviewed, and rolled back like code, keeping development, test, and production consistent.',
    oneLiner: 'Write "changing the table structure" as numbered scripts that are committed, reviewed, and rolled back like code, instead of someone logging into the database to change it by hand.',
    withoutIt: 'Schema differences slowly build up between development, test, and production, and at release time you discover a column does not exist in production and the service fails outright.',
    impl: {
      csharp: { note: 'Official from Microsoft, shipped with EF Core' },
      python: { lib: 'Alembic (with SQLAlchemy)', note: 'Django projects use the built-in migrations' },
    },
  },
  'data/orm': {
    title: 'ORM and when to write raw SQL',
    description: 'Operate the database through objects and methods to avoid most hand-written SQL; also covers ORM pitfalls and when a complex query calls for SQL instead of forcing the ORM.',
    oneLiner: 'An ORM lets you operate the database with objects and methods in code, so you rarely write SQL by hand; but it is not a cure-all, and complex queries should be written in SQL.',
    withoutIt: 'Hand-writing lots of string-concatenated SQL invites injection vulnerabilities and typos; conversely, relying on an ORM blindly quietly generates hundreds or thousands of redundant queries that drag performance down.',
    impl: {
      csharp: { lib: 'EF Core (can be paired with Dapper for complex queries)', note: 'EF Core supports parameterized raw SQL via FromSql' },
      python: { note: 'Both support running parameterized raw SQL' },
    },
  },
  'data/read-write-split': {
    title: 'Read/write splitting and replication',
    description: 'The primary handles writes and replicas share the reads, relieving database load when reads dominate; also covers the problems caused by replication lag.',
    oneLiner: 'Add several database copies: one "primary" handles writes only, and several "replicas" sync data automatically and handle reads only, sharing the query load.',
    withoutIt: 'When reads far outnumber writes, a single database is overwhelmed by queries, slows down, or even goes down; and if the primary fails, there is no ready standby.',
    impl: {
      csharp: { lib: 'EF Core with two DbContexts (read/write) or a database proxy', note: 'No built-in automatic routing; you must separate read and write connections yourself' },
      python: { lib: 'SQLAlchemy with two engines; Django\'s DATABASE_ROUTERS', note: 'Django has a built-in multi-database routing mechanism' },
    },
  },
  'data/sharding': {
    title: 'Sharding',
    description: 'Split a huge table across multiple databases or tables by a rule (such as user ID). Explains when it is actually needed, since doing it too early only adds complexity.',
    oneLiner: 'When a table grows too large for one database to hold or query, split the data into pieces by a rule (such as user ID) and store them separately.',
    withoutIt: 'Once data growth hits the limit of a single machine, neither writes nor queries can be fixed by adding resources, and the system cannot scale further. But doing it while data is still small only adds needless complexity.',
    impl: {
      csharp: { lib: 'No unified solution: pick connections by shard key yourself, or use built-in database partitioning / a distributed database', note: 'In most cases prefer the database\'s native partitioning' },
      python: { lib: 'No unified solution: route across multiple SQLAlchemy engines yourself, or use database partitioning / a distributed database', note: 'Django can implement it with multi-database routing' },
    },
  },
  'data/transactions': {
    title: 'Transactions and isolation levels',
    description: 'Bundle multi-step database operations into one unit that either fully succeeds or is fully rolled back, preventing lost money in transfers and overselling of stock.',
    oneLiner: 'Bundle multi-step operations into one unit: it counts only if everything succeeds, and if something fails midway it is as if nothing happened.',
    withoutIt: 'In a transfer, A is debited but the program crashes before crediting B, and the money vanishes; or two people grab the last item in stock at once, both orders succeed, and it is oversold.',
    impl: {
      csharp: { lib: 'EF Core (SaveChanges is transactional by default / BeginTransactionAsync)' },
    },
  },

  // ---------- frontend ----------
  'frontend/frontend-framework': {
    title: 'UI approach',
    description: 'How to build the UI: render pages directly from the backend (no separate frontend), use an integrated full-stack framework, or use a separate frontend (Astro, Next.js, React, Vue, etc.) that works with the backend through APIs.',
    oneLiner: 'The UI approach decides what a web page or mini program looks like and how it responds to clicks, and whether it is rendered directly by the backend or built as a separate frontend that only exchanges data through APIs.',
    withoutIt: 'Without a specified UI approach, the AI may mix UI code with the backend or use a different style on every page, so changing one button means searching the whole project, and adding a mini program or app later means starting over.',
    impl: {
      csharp: { lib: 'Server-side rendering: Blazor / Razor Pages; decoupled: any frontend + ASP.NET Core API', note: 'With a separate frontend, the backend only needs to configure CORS and provide OpenAPI docs' },
      python: { lib: 'Server-side rendering: Django templates / Jinja2; decoupled: any frontend + FastAPI / Django API', note: 'With a separate frontend, the backend only needs to configure CORS and provide OpenAPI docs' },
      typescript: { lib: 'Full-stack: Next.js / Nuxt; decoupled: any frontend + Fastify / NestJS / Hono API', note: 'Full-stack frameworks include a UI layer, so no separate frontend choice is needed' },
      java: { lib: 'Server-side rendering: Thymeleaf; decoupled: any frontend + Spring Boot API', note: 'With a separate frontend, the backend only needs to configure CORS and provide OpenAPI docs' },
      go: { lib: 'Server-side rendering: templ / html/template; decoupled: any frontend + Go API', note: 'With server-side rendering, keep the default escaping on' },
    },
  },

  // ---------- middleware ----------
  'middleware/background-jobs': {
    title: 'Background and scheduled jobs',
    description: 'Run slow or scheduled work outside the user request, such as report exports and daily reconciliation, avoiding request timeouts and manual execution.',
    oneLiner: 'Hand work users should not wait for to the "kitchen" to do at its own pace, and hand work that must run at a set time to an "alarm clock" that triggers it automatically.',
    withoutIt: 'A user clicks export and waits two minutes until it times out; daily reconciliation and cleanup of expired data depend on someone running them manually, and forgetting causes trouble.',
    impl: {
      csharp: { note: 'Use BackgroundService for simple loops, and Hangfire when you need persistence and a dashboard' },
      python: { note: 'Celery is the most general and mature; ARQ is lightweight but slightly less mature' },
    },
  },
  'middleware/message-queue': {
    title: 'Message queue',
    description: 'Let one program put "to-do items" into a queue while another takes them out and processes them at its own pace.',
    oneLiner: 'Place a "reception desk" between programs: the sender hands over a message and leaves, and the receiver picks it up when free.',
    withoutIt: 'Slow operations like sending email or generating reports block user requests; heavy traffic overwhelms downstream services; and when one service goes down, everything upstream fails with it.',
    impl: {
      csharp: { note: 'MassTransit and Wolverine are options for higher-level wrappers; check their licensing' },
      python: { note: 'Most projects use queues indirectly through Celery' },
    },
  },
  'middleware/object-storage': {
    title: 'Object storage and file upload',
    description: 'Store images, videos, and documents in object storage and access them by link, instead of keeping files on the application server\'s disk where they are lost when the machine is replaced.',
    oneLiner: 'An almost unlimited "network warehouse" where files are stored and fetched by name, and users can transfer files with it directly without going through your server.',
    withoutIt: 'Files on the application server\'s disk are lost when machines are replaced, are invisible to other machines, fill the disk quickly, and large uploads drag the application down.',
    impl: {
      csharp: { note: 'Most domestic cloud OSS services are S3-compatible, so you can use the S3 SDK with a different endpoint' },
      python: { lib: 'boto3 / minio / oss2 (Alibaba Cloud)' },
    },
  },
  'middleware/outbox-pattern': {
    title: 'Transactional outbox and eventual consistency',
    description: 'Save the "message to send" in the same database transaction as the business data, then have another program send it out reliably.',
    oneLiner: 'Lock the letter to be mailed into the same drawer as the order, and let a dedicated person take it out and mail it, so you never get "the order exists but the letter was never sent".',
    withoutIt: 'The order is written but the message is never sent (or vice versa), and downstream data such as inventory, notifications, and points is permanently out of sync.',
    impl: {
      csharp: { lib: 'Custom (EF Core + background polling) / MassTransit Outbox / Wolverine / CAP', note: 'Framework built-in outboxes save effort; check versions and licensing when choosing' },
      python: { lib: 'Custom (SQLAlchemy + polling process)', note: 'No de facto standard library; usually written by hand, and the logic is not complicated' },
    },
  },
  'middleware/realtime': {
    title: 'Real-time communication: WebSocket, SSE, long polling',
    description: 'Let the server push new messages to the browser (WebSocket, SSE) instead of the frontend polling an endpoint repeatedly, reducing wasted resources and notification delay.',
    oneLiner: 'Go from "asking every few seconds whether there is a new message" to "the server tells you directly when there is one".',
    withoutIt: 'The frontend can only refresh an endpoint frequently and hope for the best, which wastes server resources and still delays notifications.',
    impl: {
      csharp: { note: 'Automatically falls back among WebSocket, SSE, and long polling' },
      python: { lib: 'FastAPI built-in WebSocket / sse-starlette / python-socketio', note: 'Broadcasting across multiple instances requires extra setup such as Redis' },
    },
  },
  'middleware/redis': {
    title: 'Redis',
    description: 'A high-speed in-memory key-value database, commonly used for caching, locks, counters, and session storage.',
    oneLiner: 'An extremely fast "in-memory notebook" where data is stored and fetched by name and shared by multiple servers.',
    withoutIt: 'Each server keeps its own cache and login state, leaving data inconsistent; counting, rate limiting, and lock acquisition have to be propped up by a slow database.',
    impl: {
      csharp: { note: 'ASP.NET Core can connect through the Redis implementation of IDistributedCache' },
      python: { note: 'Async usage lives in redis.asyncio' },
    },
  },
  'middleware/reverse-proxy-gateway': {
    title: 'Reverse proxy and API gateway',
    description: 'Sit in front of applications to handle HTTPS, rate limiting, and routing in one place, so the applications doing the real work are not directly exposed to the public internet.',
    oneLiner: 'All external requests reach a "front desk" first, which handles certificates, rate limiting, and routing before passing requests to the application that does the real work.',
    withoutIt: 'Every application handles HTTPS, rate limiting, and CORS on its own, so configuration is scattered and error-prone; application ports are exposed directly to the public internet, widening the attack surface.',
    impl: {
      csharp: { lib: 'Nginx / Caddy in front; YARP (.NET reverse proxy library)', note: 'Nginx or a cloud load balancer is usually still placed in front of Kestrel' },
      python: { lib: 'Nginx / Caddy in front; uvicorn / gunicorn behind', note: 'Python application servers should not face the public internet directly' },
    },
  },
  'middleware/search-engine': {
    title: 'Search engine',
    description: 'A search engine built for full-text search, relevance ranking, and fault tolerance, faster than LIKE full-table scans and able to handle typos and synonyms.',
    oneLiner: 'Build an "index" over large amounts of text so you can find the most relevant content by keyword in seconds.',
    withoutIt: 'LIKE \'%keyword%\' scans the whole table and slows down as data grows; typos and synonyms are not matched, and results cannot be ranked by relevance.',
    impl: {
      csharp: { note: 'The official Elasticsearch client has been replaced by a new generation; choose the new client for new projects' },
    },
  },

  // ---------- ops ----------
  'ops/ci-cd': {
    title: 'Continuous integration and continuous deployment (CI/CD)',
    description: 'Automatically test and build on every commit, and release automatically once checks pass, replacing manual packaging and uploading so releases are repeatable and traceable.',
    oneLiner: 'On every code commit, machines automatically run tests and package the build, then release it automatically if all is well, with no manual steps.',
    withoutIt: 'Releases depend on one person packaging and uploading from their own computer, steps live in memory, tests and changes get missed, failures cannot be reproduced, and releasing becomes a nerve-racking event.',
    impl: {
      csharp: { note: 'dotnet restore, build, test, and publish make up the complete flow' },
      python: { note: 'Often paired with ruff and mypy for code checks' },
    },
  },
  'ops/config-environments': {
    title: 'Configuration management and multiple environments',
    description: 'Separate settings that change (addresses, passwords, switches) from the code and supply them per environment.',
    oneLiner: 'Things that vary by environment, such as database addresses, keys, and switches, are not hardcoded but read from outside at runtime.',
    withoutIt: 'A development database address gets committed and shipped to production, or a test script connects to the production database and wipes data; switching environments means changing code and repackaging.',
    impl: {
      csharp: { lib: 'appsettings.json + environment variables + IOptions', note: '.NET\'s built-in configuration system, where later sources override earlier ones' },
      python: { note: 'Requires the pydantic-settings package that matches pydantic v2; Django projects use the settings module plus environment variables' },
    },
  },
  'ops/containers': {
    title: 'Containerization (Docker and docker compose)',
    description: 'Package a program and the runtime environment it needs into one standard bundle that runs the same everywhere.',
    oneLiner: 'Pack a program together with the runtime environment it depends on into a "shipping container" that runs the same way on any machine.',
    withoutIt: '"It works on my machine" becomes a catchphrase: small differences between development, test, and production cause strange problems, and new teammates spend a whole day setting up their environment.',
    impl: {
      csharp: { lib: 'Docker + official Microsoft .NET images (mcr.microsoft.com/dotnet/*)', note: 'Use the SDK image to build and the aspnet image to run' },
      python: { lib: 'Docker + official python images (python:3.12-slim, etc.)', note: 'With many dependencies, pin versions with uv or pip' },
    },
  },
  'ops/deployment-strategies': {
    title: 'Deployment strategies',
    description: 'Use rolling, blue-green, and canary releases, feature flags, and rollback to ship new versions safely in batches that are observable and reversible.',
    oneLiner: 'Instead of swapping in the new version for everyone at once, release it in batches that are observable and reversible.',
    withoutIt: 'Every release is a gamble: when the new version has a problem, all users suffer at the same time, and rolling back to the old version takes a long time.',
    impl: {
      csharp: { lib: 'Kubernetes / cloud platform deployment + Microsoft.FeatureManagement', note: 'The platform provides deployment strategies; feature flags can use the official library' },
      python: { lib: 'Kubernetes / cloud platform deployment + hand-written flags or Unleash / OpenFeature clients', note: 'Python has no unified mainstream feature flag library yet' },
    },
  },
  'ops/error-tracking': {
    title: 'Error tracking',
    description: 'Automatically collect program exceptions, group and deduplicate them, and tell developers where the error occurred and its impact, so you do not wait for user complaints to find out.',
    oneLiner: 'Every exception the program throws is reported to a platform automatically, identical errors are grouped, and you are told how many times it happened, who was affected, and on which line of code.',
    withoutIt: 'You only learn of errors when users complain, and without the error context; many errors happen silently, with nobody noticing or fixing them.',
    impl: {
      csharp: { note: 'Sentry cloud or self-hosted; GlitchTip is compatible with the Sentry SDK' },
      python: { note: 'Integrates automatically with FastAPI, Django, Flask, and others' },
    },
  },
  'ops/health-check': {
    title: 'Health checks and graceful shutdown',
    description: 'Provide liveness and readiness endpoints so the platform knows whether the service is healthy and can accept traffic, and finish in-flight requests properly before shutting down.',
    oneLiner: 'The service exposes an "am I okay?" endpoint for the platform to query regularly, and finishes its current work before being shut down.',
    withoutIt: 'A hung service is never restarted, or a service that has just started is sent traffic before it is ready, so users see a flood of errors; and every release cuts off requests that are being processed.',
    impl: {
      csharp: { lib: 'ASP.NET Core Health Checks (built in)', note: 'Graceful shutdown is built into the Host, and the wait time is configurable' },
      python: { lib: 'Hand-written FastAPI health endpoint + uvicorn/gunicorn signal handling', note: 'No unified standard library; a simple endpoint is usually written by hand' },
    },
  },
  'ops/logging': {
    title: 'Logging',
    description: 'Have the program record what is happening in a consistent, searchable, structured format, so when production breaks you can look back and see exactly what happened.',
    oneLiner: 'Have the program write down "what happened" in a consistent, searchable format, so you can look back when something goes wrong.',
    withoutIt: 'When production fails, nobody knows what happened and you can only guess and try to reproduce it; if the problem is intermittent, there is basically no way to investigate.',
    impl: {
      csharp: { lib: 'ILogger (built in) + Serilog', note: 'ILogger is .NET\'s built-in abstraction, and Serilog is a popular structured logging implementation' },
      python: { lib: 'logging (standard library) / structlog', note: 'structlog makes structured log output easier' },
    },
  },
  'ops/metrics-monitoring': {
    title: 'Metrics, monitoring, and alerting',
    description: 'Continuously record metrics such as request volume, error rate, and response time and chart them, alerting automatically on anomalies, so users are no longer the first to discover outages.',
    oneLiner: 'Continuously record numbers such as request volume, error rate, and response time as charts, and automatically notify the on-call person when something is abnormal.',
    withoutIt: 'When the service slows down or goes down, users are the first to notice, and you cannot say when it started or whether it is getting worse.',
    impl: {
      csharp: { lib: 'OpenTelemetry .NET (Prometheus exporter) / prometheus-net', note: 'You can also produce metrics with the built-in System.Diagnostics.Metrics' },
      python: { note: 'Ready-made integration packages exist for both FastAPI and Django' },
    },
  },
  'ops/testing-strategy': {
    title: 'Testing strategy',
    description: 'Use three layers of tests (unit, integration, end-to-end) to make sure code changes do not break things, at a reasonable cost.',
    oneLiner: 'Write code that checks code automatically: after a change, run it and know within minutes whether you broke anything that used to work.',
    withoutIt: 'Every change is nerve-racking and you can only click through by hand; old features quietly break and are only noticed when users report them, so nobody dares to refactor.',
    impl: {
      csharp: { note: 'Integration tests can start the whole app with WebApplicationFactory' },
      python: { note: 'testcontainers-python is slightly less mature than the .NET version' },
    },
  },
  'ops/tracing': {
    title: 'Distributed tracing and OpenTelemetry',
    description: 'Record an "itinerary" for every request, tracking its full path through multiple services and databases and the time spent at each step, to quickly locate where it is slow.',
    oneLiner: 'Give each request an "itinerary" recording which services and databases it passed through and how long each stop took.',
    withoutIt: 'A user says "placing an order is slow", and facing ten services and three databases, you can only guess which link is slow one by one, and troubleshooting can take hours.',
    impl: {
      csharp: { note: 'Tracing is stable, and ASP.NET Core and HttpClient have ready-made instrumentation packages' },
      python: { lib: 'opentelemetry-sdk + various instrumentation packages', note: 'Tracing is stable, but automatic instrumentation packages are still iterating' },
    },
  },

  // ---------- performance ----------
  'performance/caching': {
    title: 'Caching',
    description: 'Temporarily store computed or queried results in a faster place and fetch them directly next time; covers choosing between single-machine caching and multi-machine Redis caching, and how to handle cache invalidation.',
    oneLiner: 'Temporarily keep results that are "expensive to compute or slow to change" in a faster place and fetch them directly next time, instead of recomputing.',
    withoutIt: 'Every request queries the database, so with more users the database collapses first and pages slow down too.',
    impl: {
      csharp: { lib: 'IMemoryCache (single machine) / IDistributedCache + Redis (multiple machines)', note: 'HybridCache is available since .NET 9' },
      python: { lib: 'cachetools (single machine) / redis-py (multiple machines)', note: 'Django has a built-in caching framework' },
    },
  },
  'performance/cdn': {
    title: 'CDN and static asset caching',
    description: 'Distribute rarely changing files such as images and scripts to the node closest to the user, so distant users load faster and origin bandwidth is relieved.',
    oneLiner: 'Open many "branches" across the country or even the world, so users fetch goods from the nearest branch instead of going to the central warehouse every time.',
    withoutIt: 'All users download images and scripts from your single server, so distant users load slowly, and heavy traffic saturates the server bandwidth.',
    impl: {
      csharp: { lib: 'UseStaticFiles + Cache-Control headers; the CDN is a cloud service', note: 'The CDN itself is language-agnostic; the app only needs to emit correct cache headers' },
      python: { lib: 'FastAPI StaticFiles / manually set response headers; the CDN is a cloud service', note: 'Same as above; serving static files from Nginx or object storage is preferred' },
    },
  },
  'performance/load-balancing': {
    title: 'Load balancing and stateless design',
    description: 'Spread requests across multiple servers to avoid single points of failure, and let any server handle any request so you can scale out at any time.',
    oneLiner: 'A "triage nurse" at the door sends people to different windows, and every clerk at every window can handle all kinds of business, so it makes no difference who serves you.',
    withoutIt: 'When one server cannot cope you can only buy a pricier machine; if it goes down the whole site is unavailable; and after adding machines, users are inexplicably logged out.',
    impl: {
      csharp: { lib: 'Nginx / cloud load balancer / YARP; app side: shared Data Protection keys + distributed cache', note: 'The key is that the application is stateless, not any particular library' },
      python: { lib: 'Nginx / cloud load balancer; app side: external session store (Redis)', note: 'gunicorn with multiple processes also requires statelessness' },
    },
  },

  // ---------- security ----------
  'security/audit-log': {
    title: 'Audit log',
    description: 'Record who did what to what and when, for accountability, traceability, and compliance.',
    oneLiner: 'An audit log is the "surveillance footage" of critical operations: logins, permission changes, deletions, exports, and transfers each leave a non-repudiable record.',
    withoutIt: 'When data is changed or deleted, nobody knows who did it, when, or from where; incidents cannot be attributed, and compliance checks cannot be passed.',
    impl: {
      csharp: { lib: 'EF Core SaveChanges interceptor / Serilog / custom audit table', note: 'Third-party libraries such as Audit.NET also exist; evaluate before using' },
      python: { lib: 'Django signals / django-simple-history / custom audit table', note: 'FastAPI usually records this itself through dependencies or middleware' },
    },
  },
  'security/authn-authz': {
    title: 'Authentication and authorization',
    description: 'Authentication confirms who you are, and authorization decides what you can do. They must be done separately and both are required, otherwise you get unauthorized access or forged identities.',
    oneLiner: 'Authentication verifies identity; authorization checks permissions. The two must be done separately, and neither can be skipped.',
    withoutIt: 'Either anyone can access other people\'s data (no authorization), or identities can be forged (no authentication).',
    impl: {
      csharp: { note: 'The official solution; use Policy for authorization' },
      python: { note: 'Use argon2 or bcrypt for password hashing' },
    },
  },
  'security/https-tls': {
    title: 'HTTPS and certificates',
    description: 'Use HTTPS to encrypt transport and verify the site\'s identity, preventing eavesdropping, tampering, and impersonation on networks such as public Wi-Fi.',
    oneLiner: 'HTTPS is "HTTP with a lock". Data is encrypted in transit, and a certificate proves that you really are connected to this website.',
    withoutIt: 'On public networks such as café Wi-Fi, others can see and modify your passwords, cookies, and all data; browsers will also show a "Not secure" warning.',
    impl: {
      csharp: { note: 'In production TLS is usually terminated by Nginx or a cloud load balancer' },
      python: { lib: 'Handled by the reverse proxy (Nginx/Caddy) + Django SECURE_* settings', note: 'Python applications generally do not handle certificates themselves' },
    },
  },
  'security/jwt-session': {
    title: 'JWT and sessions (cookie sessions)',
    description: 'How the server remembers you after login: compares the trade-offs of server-side sessions and JWT tokens, and how to invalidate a stolen token.',
    oneLiner: 'A session stores "who you are" on the server and gives the browser only an ID; a JWT signs "who you are" and puts it directly in a token the client carries around.',
    withoutIt: 'You must re-enter your password on every request, or login state can be forged, or it cannot be revoked after being stolen.',
    impl: {
      csharp: { lib: 'Cookie authentication (built in) / Microsoft.AspNetCore.Authentication.JwtBearer', note: 'Both are official solutions' },
      python: { lib: 'Django Session / PyJWT / FastAPI dependencies', note: 'Django defaults to cookie sessions' },
    },
  },
  'security/oauth-sso': {
    title: 'OAuth2, OIDC, and single sign-on',
    description: 'Let users sign in with WeChat, Google, or a company account, or sign in once to access multiple systems.',
    oneLiner: 'OAuth2 solves "authorizing a third party to access my data"; OIDC adds "confirming who I am" on top of it; single sign-on (SSO) means signing in once and passing through everywhere.',
    withoutIt: 'Every system stores its own accounts and passwords, users cannot remember them, departing employees must be removed from each system one by one, and the risk of password leaks multiplies.',
    impl: {
      csharp: { lib: 'Microsoft.AspNetCore.Authentication.OpenIdConnect / OAuth and per-provider packages', note: 'For a self-hosted identity service, consider Keycloak or Duende IdentityServer (commercial license)' },
      python: { note: 'Prefer a mature identity service and do not implement the protocol yourself' },
    },
  },
  'security/password-hashing': {
    title: 'Password hashing and salting',
    description: 'Never store passwords in plaintext; process them with a slow hashing algorithm such as Argon2 or bcrypt plus a salt, so a database leak does not expose the original passwords.',
    oneLiner: 'Turn a password into gibberish with a dedicated algorithm that only works one way and cannot be reversed, then store it; mix in a random "salt" per user so identical passwords produce different results.',
    withoutIt: 'Once the database leaks (which is very common), every user\'s password is exposed at once; and since many people reuse one password across sites, the damage spreads to other platforms.',
    impl: {
      csharp: { note: 'Already built in when using Identity, so you need not handle it yourself' },
      python: { lib: 'argon2-cffi / bcrypt / Django\'s built-in make_password', note: 'Django uses PBKDF2 by default and can be switched to Argon2' },
    },
  },
  'security/rbac': {
    title: 'Role-based access control (RBAC)',
    description: 'Role-based access control: bundle permissions into roles and assign roles to users, so adding a position or moving an employee needs no code change and permissions are easy to explain.',
    oneLiner: 'RBAC (role-based access control): user, then role, then permission, so an administrator only needs to decide "what role this person has".',
    withoutIt: 'Permissions are scattered through if-statements in code, so adding a position means changing code in several places; after employees change roles a pile of leftover permissions remains, and nobody can say who can do what.',
    impl: {
      csharp: { lib: 'ASP.NET Core authorization (Roles / Policy)', note: 'Use Policy and Requirement for complex rules' },
      python: { lib: 'Django Groups & Permissions / FastAPI dependencies / Casbin', note: 'Built into Django; Casbin suits a standalone permission engine' },
    },
  },
  'security/secrets-management': {
    title: 'Secrets and configuration management',
    description: 'Where to keep database passwords, API keys, and signing keys, how to use them, and how to rotate them.',
    oneLiner: 'Secrets such as passwords, keys, and tokens are never written into code or the repository; they are read at runtime from environment variables or a dedicated secrets service, and rotated regularly.',
    withoutIt: 'The moment code is pushed to GitHub, the database password and cloud account keys become public; attackers can find and abuse them within minutes, and both your bill and your data suffer.',
    impl: {
      csharp: { lib: 'Environment variables / User Secrets (development) / Azure Key Vault configuration provider', note: 'IConfiguration reads all sources in a unified way' },
      python: { lib: 'Environment variables / pydantic-settings / python-dotenv (development) / cloud secrets service SDKs', note: 'For secrets services, use HashiCorp Vault or the offerings of the cloud vendors' },
    },
  },
  'security/web-attacks': {
    title: 'Common attacks: SQL injection, XSS, CSRF, CORS',
    description: 'Explains how the four most common web attacks, injection, XSS, CSRF, and CORS, work, what they cause, and how to defend against them.',
    oneLiner: 'These four terms are essential introductory material for web security: do not execute user input as code (injection, XSS), do not let others forge requests as the user (CSRF), and do not casually open up cross-site access (CORS).',
    withoutIt: 'The entire database is dumped or deleted, user accounts are hijacked, and users are made to transfer money or change passwords without knowing it.',
    impl: {
      csharp: { lib: 'EF Core parameterization / Razor auto-encoding / Antiforgery / CORS middleware', note: 'Framework defaults block most of it; the key is not to bypass them' },
      python: { lib: 'Django ORM / template auto-escaping / CSRF middleware / CORSMiddleware', note: 'Likewise, do not bypass the framework\'s default protections' },
    },
  },
};
