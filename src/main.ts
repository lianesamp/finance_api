import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global ValidationPipe — validates EVERY incoming request body
  // against its DTO decorators. Set once, works everywhere.
  //
  // whitelist: true  → strips unknown fields (like $request->validated())
  // transform: true  → auto-converts types (string "5" → number 5)
  // forbidNonWhitelisted: true → returns 400 if unknown fields are sent
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);

  await app.listen(port);
}
await bootstrap();
