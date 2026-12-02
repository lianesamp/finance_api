import Joi from 'joi';

/**
 * Joi schema that validates every required .env variable at startup.
 *
 * Laravel comparison: imagine adding a "boot check" in AppServiceProvider
 * that throws if config('database.url') is null — but for ALL env vars,
 * with type/format validation, automatically.
 */
export const envValidationSchema = Joi.object({
  // Database (pooled = app traffic, unpooled = migrations)
  DATABASE_URL: Joi.string().required(),
  DATABASE_URL_UNPOOLED: Joi.string().optional(),

  // JWT
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('7d'),

  // Server
  PORT: Joi.number().default(3000),

  // CORS
  CORS_ORIGIN: Joi.string().default('http://localhost:4200'),
});
