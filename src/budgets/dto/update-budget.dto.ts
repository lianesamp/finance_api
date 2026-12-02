import { IsInt, IsOptional, IsPositive } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Only the limit can be updated on a budget.
 * Changing categoryId or month would mean a different budget entirely.
 */
export class UpdateBudgetDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  limit?: number;
}
