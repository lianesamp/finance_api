import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/**
 * PrismaModule is marked @Global() so every module can inject PrismaService
 * without importing PrismaModule explicitly.
 *
 * Laravel comparison: like registering a singleton in AppServiceProvider
 * that's available everywhere — DB::connection() is always there.
 *
 * "exports" tells NestJS that other modules can inject PrismaService.
 * Without exports, PrismaService would be private to this module.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
