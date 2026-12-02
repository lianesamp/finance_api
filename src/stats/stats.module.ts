import { Module } from '@nestjs/common';
import { StatsController } from './stats.controller.js';
import { StatsService } from './stats.service.js';

/**
 * Stats module — read-only aggregation endpoints.
 * No CRUD, no entity of its own. Just a controller + service
 * that query transactions via Prisma.
 *
 * Laravel equivalent: a controller with only index-style methods,
 * registered in routes/api.php without a model.
 */
@Module({
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
