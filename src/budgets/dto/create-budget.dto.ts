import { IsInt, IsPositive, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBudgetDto {
  @Type(() => Number)
  @IsInt()
  categoryId!: number;

  /** Month in YYYY-MM format, e.g. "2024-06" */
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM format' })
  month!: string;

  /** Budget limit in cents. $500.00 = 50000 */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  limit!: number;
}
