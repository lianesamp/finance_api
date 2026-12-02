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
