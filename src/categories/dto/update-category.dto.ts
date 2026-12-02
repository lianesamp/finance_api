import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto.js';

/**
 * PartialType() makes all fields from CreateCategoryDto optional.
 * So PATCH /categories/:id only needs the fields you want to update.
 *
 * Laravel comparison: like having a separate UpdateCategoryRequest
 * where every rule is nullable, or using 'sometimes' on all rules.
 */
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
