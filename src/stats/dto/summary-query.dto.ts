import { Matches } from 'class-validator';

export class SummaryQueryDto {
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM format' })
  month!: string;
}
