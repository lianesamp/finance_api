import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * PrismaService wraps PrismaClient so NestJS can inject it.
 *
 * Laravel comparison: this is like a singleton DB connection registered in
 * a Service Provider. In Laravel you'd use DB::connection() or Eloquent
 * directly. Here, any service that needs the database gets PrismaService
 * injected via its constructor.
 *
 * OnModuleInit  → connects to DB when the module loads (like boot() in a provider)
 * OnModuleDestroy → disconnects cleanly on shutdown (like a terminating middleware)
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
