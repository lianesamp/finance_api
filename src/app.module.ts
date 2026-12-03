import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { envValidationSchema } from './config/env.validation.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { BudgetsModule } from './budgets/budgets.module.js';
import { StatsModule } from './stats/stats.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),

    /**
     * ThrottlerModule — rate limiting.
     * 60 requests per 60 seconds per IP.
     * Like Route::middleware('throttle:60,1') in Laravel.
     *
     * Combined with APP_GUARD below, it applies globally to all routes.
     * Like adding throttle middleware to the 'api' middleware group.
     */
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 60 }],
    }),

    PrismaModule,
    AuthModule,
    CategoriesModule,
    TransactionsModule,
    BudgetsModule,
    StatsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,

    /**
     * APP_GUARD registers a guard globally (every route, every module).
     * Like adding middleware to the global $middleware array in Laravel's
     * app/Http/Kernel.php.
     *
     * We register ThrottlerGuard as its own provider, then reference it
     * with useExisting. This lets tests override ThrottlerGuard with a
     * stub via .overrideProvider(ThrottlerGuard).useValue(...).
     */
    ThrottlerGuard,
    {
      provide: APP_GUARD,
      useExisting: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
