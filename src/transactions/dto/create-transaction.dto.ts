import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType } from '@prisma/client';

export class CreateTransactionDto {
  /** Category ID this transaction belongs to */
  @Type(() => Number)
  @IsInt()
  categoryId!: number;

  /** e.g. "Grocery shopping" */
  @IsString()
  @IsNotEmpty()
  description!: string;

  /** Amount in cents, always positive. $50.00 = 5000 */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  amount!: number;

  /** 'income' or 'expense' */
  @IsEnum(TransactionType)
  type!: TransactionType;

  /** Date in YYYY-MM-DD format */
  @IsDateString()
  date!: string;
}
