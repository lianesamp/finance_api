import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  /**
   * Helmet — sets security-related HTTP headers (X-Content-Type-Options,
   * Strict-Transport-Security, X-Frame-Options, etc.).
   * Like Laravel's \Illuminate\Http\Middleware\SetCacheHeaders
   * and secure-headers middleware combined.
   */
  app.use(
    helmet({
      // Relax CSP for the Swagger UI page, which loads inline scripts
      // and stylesheets from cdn.jsdelivr.net. Without this, Helmet's
      // default Content-Security-Policy blocks Swagger's assets.
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net'],
          imgSrc: ["'self'", 'data:', 'cdn.jsdelivr.net'],
        },
      },
    }),
  );

  /**
   * CORS — controls which origins can call the API from a browser.
   * Like Laravel's config/cors.php.
   * We read the allowed origin from .env so it's easy to change per environment.
   */
  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN', 'http://localhost:4200'),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global ValidationPipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Swagger / OpenAPI documentation at /docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Finance API')
    .setDescription('REST API for personal finance tracking')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = configService.get<number>('PORT', 3000);

  await app.listen(port);
}
await bootstrap();
