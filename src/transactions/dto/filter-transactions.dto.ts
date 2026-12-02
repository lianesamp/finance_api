import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType } from '@prisma/client';

/**
 * FilterTransactionsDto validates GET /transactions query params.
 *
 * Laravel comparison: like adding validation rules to a FormRequest
 * used on the index() method, with 'sometimes' on every rule:
 *   'month' => 'sometimes|regex:/^\d{4}-\d{2}$/',
 *   'categoryId' => 'sometimes|integer',
 *   'type' => 'sometimes|in:income,expense',
 *   ...
 *
 * @IsOptional() = 'sometimes' — only validate if present.
 * @Type(() => Number) converts query string "5" to number 5.
 * Like $casts in Eloquent or (int) in a FormRequest prepareForValidation().
 */
export class FilterTransactionsDto {
  /** Filter by month: "YYYY-MM" */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM format' })
  month?: string;

  /** Filter by category ID */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  /** Filter by type: 'income' or 'expense' */
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  /** Search in description (case-insensitive) */
  @IsOptional()
  @IsString()
  search?: string;

  /** Sort field */
  @IsOptional()
  @IsEnum(['date', 'amount'], { message: 'sort must be date or amount' })
  sort?: 'date' | 'amount';

  /** Sort order */
  @IsOptional()
  @IsEnum(['asc', 'desc'], { message: 'order must be asc or desc' })
  order?: 'asc' | 'desc';

  /** Page number (1-based) */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  /** Items per page */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
