import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateCategoryDto {
  /** Category name, e.g. "Food & Drinks" */
  @IsString()
  @IsNotEmpty()
  name!: string;

  /** Material icon name, e.g. "restaurant" */
  @IsString()
  @IsNotEmpty()
  icon!: string;

  /** Hex color, e.g. "#FF5722" */
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'color must be a hex color (e.g. #FF5722)' })
  color!: string;
}
