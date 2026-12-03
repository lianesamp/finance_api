# Learning Glossary -- NestJS (coming from Laravel)

## Step 1: Scaffold

- **NestJS CLI** -- Command-line tool that generates project boilerplate. Like `laravel new` or `composer create-project`.
- **`main.ts`** -- The app entry point. Calls `NestFactory.create()` to boot the app and `app.listen()` to start the server. Like `public/index.php` + `bootstrap/app.php`.
- **`@Module()` decorator** -- Groups related controllers, providers, and imports into a unit. Like a Laravel Service Provider that registers bindings + a route group combined.
- **`@Controller()` decorator** -- Marks a class as a route handler. Like `class UserController extends Controller` in Laravel.
- **`@Injectable()` decorator** -- Marks a class so NestJS can manage and inject it via the constructor. Like `$this->app->bind()` in a Laravel Service Provider.
- **`@Get()`, `@Post()`, etc.** -- Route decorators on controller methods. Like `Route::get()` / `Route::post()` in `routes/web.php`.
- **Constructor injection** -- NestJS reads the type from the constructor (`constructor(private readonly service: MyService)`) and auto-injects. Laravel does the same with type-hinted parameters.
- **Vitest** -- Test runner used by NestJS 12 (replaces Jest). Faster, uses native ESM. Like PHPUnit for PHP.
- **ESM (ES Modules)** -- JavaScript module system using `import`/`export`. NestJS 12 defaults to ESM (`"type": "module"` in package.json), requiring `.js` extensions in imports.
- **OxLint** -- Fast linter used by NestJS 12 (replaces ESLint). Like PHP-CS-Fixer or Pint for PHP.

## Step 2: Environment Config

- **`@nestjs/config` / `ConfigModule`** -- Loads `.env` files and provides a `ConfigService` you can inject anywhere. Like Laravel's `config()` helper + `env()` function.
- **`forRoot()` pattern** -- A static method on a module that returns a configured dynamic module. Like calling a Service Provider's `register()` with options. Many NestJS modules use this: `ConfigModule.forRoot()`, `JwtModule.forRoot()`, `ThrottlerModule.forRoot()`.
- **`isGlobal: true`** -- Makes a module available in every other module without explicit imports. Like a Laravel singleton that's always resolved from the container.
- **`ConfigService`** -- Injectable service to read env values: `configService.get<number>('PORT')`. Like `config('app.port')` in Laravel. Type-safe with generics.
- **Joi** -- Schema validation library. Here we use it to validate `.env` values at boot time. If `DATABASE_URL` is missing, the app crashes immediately instead of failing later at runtime. No direct Laravel equivalent (Laravel validates requests, not env).

## Step 3: Prisma ORM

- **Prisma** -- A type-safe ORM for Node.js. Unlike Eloquent (Active Record), Prisma uses a schema-first approach: you define models in `schema.prisma`, and Prisma generates a typed client. No model classes — you call `prisma.user.create()` instead of `User::create()`.
- **`schema.prisma`** -- Single file defining all models, relations, and enums. Like combining all Laravel migration files + Eloquent model definitions into one file.
- **`prisma migrate dev`** -- Generates SQL from schema changes and applies it. Like `php artisan migrate`. Creates a `migrations/` folder with timestamped SQL files.
- **`prisma generate`** -- Regenerates the TypeScript client from the schema. Run after every schema change. Like rebuilding Eloquent models from migrations.
- **`@map()` / `@@map()`** -- Maps TypeScript camelCase names to snake_case DB columns/tables. Like Eloquent's `$table` property or custom column names.
- **`PrismaService`** -- An `@Injectable()` wrapper around `PrismaClient` so NestJS can inject it. Like a singleton DB connection in Laravel's service container.
- **`@Global()` decorator** -- Makes a module's exports available everywhere without importing it. Like `DB::` facade being globally available in Laravel.
- **`OnModuleInit` / `OnModuleDestroy`** -- NestJS lifecycle hooks. `onModuleInit` runs when the module loads (like `boot()` in a Service Provider). `onModuleDestroy` runs on shutdown (like a terminating middleware).
- **Integer cents** -- Storing money as integers ($50.00 = 5000). Avoids floating-point rounding. The standard in fintech (Stripe, PayPal). Frontend divides by 100 for display.
- **Pooled vs Unpooled connections** -- Pooled (PgBouncer) shares connections for app traffic. Unpooled (direct) is needed for migrations that use transactions. Like separate connections for `artisan migrate` vs app requests.

## Step 4: Auth (Register + Login)

- **DTO (Data Transfer Object)** -- A plain class with `class-validator` decorators that defines and validates request bodies. The NestJS equivalent of a Laravel Form Request. Each decorator (`@IsEmail()`, `@MinLength(8)`) is a validation rule.
- **`class-validator`** -- Decorator-based validation library. `@IsEmail()` = `'email'` rule, `@MinLength(8)` = `'min:8'`, `@IsNotEmpty()` = `'required'`.
- **`class-transformer`** -- Converts plain objects into class instances and handles type conversion. `whitelist: true` strips unknown fields (like `$request->validated()`).
- **Global `ValidationPipe`** -- Set once in `main.ts`, validates every request body automatically against DTO decorators. Like having Form Request validation on every route without declaring it per-route.
- **`whitelist` / `forbidNonWhitelisted`** -- `whitelist: true` silently strips unknown fields. `forbidNonWhitelisted: true` returns 400 if unknown fields are sent. Like `$request->validated()` but stricter.
- **`@Body()` decorator** -- Extracts the request body and passes it to the method parameter. Like `$request->all()` or type-hinting a Form Request in a Laravel controller.
- **`@HttpCode(HttpStatus.OK)`** -- Overrides the default status code. POST defaults to 201 in NestJS; login should return 200. Like `return response()->json($data, 200)`.
- **`ConflictException` / `UnauthorizedException`** -- Built-in NestJS exceptions that map to HTTP 409/401. Like `abort(409, 'Email taken')` or `abort(401, 'Invalid credentials')`.
- **`JwtModule.registerAsync()`** -- Configures JWT using a factory function that receives `ConfigService`. The "async" variant lets you inject dependencies. Like reading `config('jwt.secret')` in `config/auth.php`.
- **argon2** -- Password hashing algorithm (Argon2id variant). More secure than bcrypt, winner of the Password Hashing Competition. `argon2.hash()` = `Hash::make()`, `argon2.verify()` = `Hash::check()`.

## Step 5: JWT Guard + /auth/me

- **Guard** -- Runs before a controller method and decides whether the request is allowed. `@UseGuards(JwtAuthGuard)` = `->middleware('auth:sanctum')`. Returns true (proceed) or throws 401. Guards are for authorization; middleware is more general.
- **Passport Strategy** -- Tells Passport HOW to validate credentials. `JwtStrategy` extracts the Bearer token, verifies the signature, and attaches user data to the request. Like configuring a guard driver in `config/auth.php`.
- **`PassportStrategy(Strategy, 'jwt')`** -- Registers the strategy with name `'jwt'`. The name is referenced in `AuthGuard('jwt')`. Like naming a guard driver so you can use `auth('api')`.
- **`validate()` method** -- Called after the JWT is verified. Its return value becomes `request.user`. Like what Sanctum attaches to `$request->user()`.
- **Custom Parameter Decorator** -- `createParamDecorator()` lets you define `@CurrentUser()` to extract `request.user` cleanly. Like `auth()->user()` or `$request->user()` in Laravel. Avoids `@Req()` boilerplate.
- **`ExecutionContext`** -- NestJS abstraction over the HTTP request. Guards and decorators use `ctx.switchToHttp().getRequest()` to access the Express request. No direct Laravel equivalent; it's internal plumbing.
- **Field exclusion** -- `const { passwordHash, ...profile } = user` uses destructuring to omit sensitive fields. Like Eloquent's `$hidden = ['password']`, but explicit per query instead of globally on the model.

## Step 6: Swagger / OpenAPI

- **`@nestjs/swagger`** -- Auto-generates interactive API docs from your controllers and DTOs. Like Laravel Scramble or L5-Swagger. Visit `/docs` to see and test all endpoints.
- **`DocumentBuilder`** -- Fluent API to configure Swagger metadata (title, version, auth scheme). `addBearerAuth()` adds the "Authorize" button so you can paste a JWT and test protected endpoints.
- **`SwaggerModule.setup('docs', app, document)`** -- Mounts the Swagger UI at `/docs`. The `document` is the OpenAPI spec generated from your code.
- **Swagger CLI plugin** -- Configured in `nest-cli.json`. Reads DTO property types and `class-validator` decorators automatically, so you don't need `@ApiProperty()` on every field. `introspectComments: true` turns JSDoc comments into descriptions.
- **`@ApiTags('Auth')`** -- Groups endpoints under a section in the Swagger UI. Like organizing routes in a Postman collection.
- **`@ApiBearerAuth()`** -- Marks an endpoint as requiring JWT auth in Swagger. Adds a lock icon and sends the token from the "Authorize" button.

## Step 7: Categories CRUD

- **Resource controller** -- A controller with `@Post()`, `@Get()`, `@Get(':id')`, `@Patch(':id')`, `@Delete(':id')`. Exactly like `Route::resource('categories', CategoryController::class)` in Laravel.
- **`@Param('id', ParseIntPipe)`** -- Extracts a route parameter and validates/converts it. `ParseIntPipe` converts string `"5"` to number `5`, returns 400 if invalid. Like Laravel's implicit model binding type safety.
- **`ParseIntPipe`** -- A built-in Pipe that transforms and validates. Pipes run between Guards and the controller method. Like Laravel's route parameter casting.
- **`PartialType(CreateCategoryDto)`** -- From `@nestjs/swagger`. Creates a new class where all fields are optional. Used for PATCH/update DTOs. Like a Laravel Form Request where every rule has `'sometimes'`.
- **Ownership pattern** -- Every service method takes `userId` and filters queries by it. If a resource doesn't exist or belongs to another user, return 404 (never 403, to avoid leaking existence). Like a Laravel Policy that checks `$user->id === $model->user_id`.
- **Class-level decorators** -- `@UseGuards(JwtAuthGuard)` and `@ApiBearerAuth()` on the class apply to ALL methods. Like `Route::middleware('auth:sanctum')->group(...)` wrapping all resource routes.

## Step 8: Transactions CRUD + Filters

- **`@Query()` decorator** -- Reads query string parameters into a DTO. Like `$request->query()` in Laravel, but validated automatically by the global ValidationPipe.
- **`@Type(() => Number)`** -- From `class-transformer`. Query params arrive as strings; this converts them to numbers before validation. Like `$casts` in Eloquent or `prepareForValidation()` in a Form Request.
- **`@IsOptional()`** -- Marks a DTO field as optional. Only validates if present. Like `'sometimes'` in Laravel validation rules.
- **Dynamic `where` building** -- Building a Prisma filter object conditionally: `if (month) where.date = { gte, lt }`. Like Eloquent's `->when($month, fn($q) => $q->whereBetween(...))`.
- **`Prisma.TransactionWhereInput`** -- A generated TypeScript type for the `where` clause. Provides autocomplete for all filterable fields. No Eloquent equivalent — Eloquent uses dynamic method calls.
- **`prisma.$transaction([...])"`** -- Runs multiple queries in a single DB transaction. Used here to run count + findMany in parallel. Like `DB::transaction()` in Laravel.
- **Pagination pattern** -- `skip: (page - 1) * limit, take: limit` with a `meta` object in the response. Like `->paginate()` but manual. Returns `{ data, meta: { total, page, limit, lastPage } }`.
- **Cross-resource validation** -- When creating a transaction, verify the `categoryId` belongs to the current user. Prevents referencing another user's category.

## Step 9: Budgets CRUD

- **Prisma error `P2002`** -- Unique constraint violation. Thrown when inserting a duplicate `(categoryId, month)` budget. We catch `PrismaClientKnownRequestError` with code `P2002` and throw `ConflictException` (409). Like catching `QueryException` with SQLSTATE `23505` in Laravel.
- **`ConflictException` (409)** -- HTTP 409 means the request conflicts with existing data. Clearer than a generic 400 for duplicate-entry errors. Like `abort(409, '...')`.
- **Route order matters** -- `GET /budgets/status` must be defined BEFORE `GET /budgets/:id`, otherwise NestJS matches "status" as an `:id` parameter. Like Laravel where specific routes come before wildcard `{id}` routes.
- **`groupBy` + map merge** -- The budget status query uses Prisma `groupBy` to get spending per category, then merges with budget limits in JS. Like using `selectRaw('SUM(amount)')` + `groupBy('category_id')` in Eloquent, then zipping with the budget records.

## Step 10: Stats Endpoints

- **Read-only module** -- Not every module needs CRUD. The `StatsModule` has only `GET` endpoints with aggregation queries. Like a Laravel controller with only `index()` and `show()` — no model, no store/update/delete.
- **`prisma.transaction.groupBy()`** -- Groups rows and applies aggregation functions (`_sum`). Used to total income vs expenses. Like `Transaction::selectRaw('type, SUM(amount)')->groupBy('type')->get()` in Eloquent.
- **`prisma.transaction.aggregate()`** -- Runs aggregate functions (sum, avg, count, min, max) on a filtered set. Like `Transaction::where(...)->sum('amount')`.
- **`prisma.$queryRaw`** -- Executes raw SQL when Prisma's query builder can't express the query (e.g., `to_char()` for date formatting, conditional `SUM` with `CASE WHEN`). Like `DB::select()` in Laravel. Returns typed results with the `Prisma.sql` tagged template.
- **`Prisma.sql` tagged template** -- Safe parameterized queries: `` Prisma.sql`SELECT ... WHERE user_id = ${userId}` `` prevents SQL injection. Like Laravel's `DB::select('... WHERE user_id = ?', [$userId])`.

## Step 11: Security (Helmet, CORS, Throttler)

- **`helmet`** -- Express middleware that sets security HTTP headers (X-Content-Type-Options, Strict-Transport-Security, X-Frame-Options, etc.). Called with `app.use(helmet())` in `main.ts`. Like Laravel's `\Illuminate\Http\Middleware\SecurityHeaders` or the `secure-headers` package.
- **`app.enableCors()`** -- Configures Cross-Origin Resource Sharing. Controls which browser origins can call the API. `origin` reads from `.env` so it's different per environment. Like `config/cors.php` in Laravel.
- **`@nestjs/throttler` / `ThrottlerModule`** -- Rate limiting. `ttl: 60000, limit: 60` = 60 requests per 60 seconds per IP. Like `Route::middleware('throttle:60,1')` in Laravel.
- **`APP_GUARD`** -- A special NestJS token that registers a guard globally for every route. `{ provide: APP_GUARD, useClass: ThrottlerGuard }` applies rate limiting everywhere. Like adding `throttle` to the `$middleware` array in `app/Http/Kernel.php`.
- **NestJS request lifecycle** -- The order: Middleware → Guards → Interceptors → Pipes → Controller → Interceptors → Exception Filters. Helmet runs as middleware (first), ThrottlerGuard as a guard (second), ValidationPipe as a pipe (fourth). Like Laravel's middleware stack + Form Request + exception handler, but more explicit layers.

## Step 12: Docker Compose

- **Multi-stage Dockerfile** -- Two `FROM` stages: `build` (install all deps + compile TS) and `production` (copy only compiled JS + prod deps). The final image is smaller and has no devDependencies. Like having separate `composer install --no-dev` and `artisan optimize` stages.
- **`npm ci`** -- Clean install from `package-lock.json` (deterministic). `--omit=dev` skips devDependencies in the prod stage. Like `composer install --no-dev --prefer-dist`.
- **`docker-compose.yml`** -- Declares services (Postgres + API) and their relationships. `docker compose up` starts everything. Like Laravel Sail's `docker-compose.yml`.
- **`depends_on` + `healthcheck`** -- Ensures the API container waits until Postgres is ready. `pg_isready` checks if Postgres accepts connections. Like Sail's `depends_on` with health conditions.
- **`prisma migrate deploy`** -- Runs pending migrations without generating new ones. Used in production/Docker. `migrate dev` is for development (generates + applies). Like `php artisan migrate --force` in production vs `artisan make:migration` in dev.
- **`.dockerignore`** -- Files excluded from the Docker build context. Like `.gitignore` but for Docker. Prevents `node_modules`, `.env`, and `.git` from being sent to the Docker daemon.
- **`USER node`** -- Runs the container as a non-root user. A security best practice. Like running Laravel as `www-data` instead of `root`.

## Step 13: Tests (Unit + E2e)

- **`Test.createTestingModule()`** -- Creates a NestJS module for testing. You pass providers/imports, then `.compile()` it. Like building a fresh Laravel app with `Mockery` bindings for each test.
- **`vi.fn()`** -- Vitest's mock function. Creates a spy you can program with `.mockResolvedValue()` and inspect with `.toHaveBeenCalledWith()`. Like `Mockery::mock()->shouldReceive('findByEmail')->andReturn(...)` in Laravel.
- **Unit test vs e2e test** -- Unit tests mock all dependencies (DB, JWT) and test one class in isolation. E2e tests boot the full app module with Supertest and test the HTTP layer end-to-end. Like Laravel Unit Tests (`TestCase`) vs Feature Tests (`$this->postJson()`).
- **`overrideProvider(X).useValue(mock)`** -- Replaces a real provider with a mock in the test module. Used to swap PrismaService with an in-memory fake. Like binding a mock in Laravel's container: `$this->app->instance(UserRepo::class, $mock)`.
- **`useExisting` vs `useClass` for APP_GUARD** -- `{ provide: APP_GUARD, useClass: ThrottlerGuard }` can't be overridden in tests. Changing to `useExisting` (with ThrottlerGuard as a separate provider) lets tests swap it via `.overrideProvider(ThrottlerGuard)`.
- **`app.useGlobalPipes()` in tests** -- `main.ts` doesn't run in tests, so global pipes (ValidationPipe) must be set manually in the test setup. If you skip this, validation decorators on DTOs won't work. Like needing `$this->withMiddleware()` in Laravel tests.
- **`request(app.getHttpServer())`** -- Supertest sends HTTP requests to the NestJS app without opening a real port. Like `$this->postJson('/api/auth/register', $data)` in Laravel Feature Tests.
- **`test.env` in vitest config** -- Environment variables set in `vitest.config.ts` under `test.env`. Runs before any module import, so ConfigModule reads them correctly. Like `.env.testing` in Laravel.

## Step 14: CI + README

- **GitHub Actions** -- CI/CD service built into GitHub. A YAML file in `.github/workflows/` defines jobs that run on push/PR. Like setting up a `.gitlab-ci.yml` or a Jenkins pipeline. Each `step` is a command.
- **`actions/checkout@v4`** -- Official action that clones the repo into the runner. Every workflow needs this first.
- **`actions/setup-node@v4`** -- Sets up Node.js with a specific version and optionally caches `npm` dependencies. The `cache: npm` option restores `node_modules` from cache to speed up installs.
- **`npm ci`** -- Clean install from `package-lock.json`. Faster and more deterministic than `npm install`. Used in CI because it fails on lockfile mismatches instead of silently updating them. Like `composer install --no-interaction --prefer-dist`.
- **CI environment variables** -- Defined at the workflow `env:` level so all steps share them. The database URL points to a fake host (tests mock Prisma anyway). The JWT secret just needs to pass Joi validation (min 32 chars).
