import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { StatsService } from './stats.service.js';
import { SummaryQueryDto } from './dto/summary-query.dto.js';
import { MonthlyQueryDto } from './dto/monthly-query.dto.js';

/**
 * Read-only stats endpoints — no CRUD, only aggregations.
 * Not every module needs full CRUD. This one has a controller
 * and a service, but only GET methods.
 *
 * Like a Laravel controller with only index() and show().
 */
@ApiTags('Stats')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  /** Balance, income, expenses for a month */
  @Get('summary')
  getSummary(
    @CurrentUser('userId') userId: number,
    @Query() query: SummaryQueryDto,
  ) {
    return this.statsService.getSummary(userId, query.month);
  }

  /** Spending per category for the donut chart */
  @Get('by-category')
  getByCategory(
    @CurrentUser('userId') userId: number,
    @Query() query: SummaryQueryDto,
  ) {
    return this.statsService.getByCategory(userId, query.month);
  }

  /** Income vs expenses per month for the bar chart */
  @Get('monthly')
  getMonthly(
    @CurrentUser('userId') userId: number,
    @Query() query: MonthlyQueryDto,
  ) {
    return this.statsService.getMonthly(userId, query.months);
  }
}
