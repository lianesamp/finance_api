import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

/**
 * Resource controller — full CRUD for categories.
 *
 * Laravel equivalent:
 *   Route::resource('categories', CategoryController::class)
 *       ->middleware('auth:sanctum');
 *
 * @ApiBearerAuth() on the class applies to ALL methods.
 * @UseGuards(JwtAuthGuard) on the class protects ALL methods.
 * Like Route::middleware('auth:sanctum')->group(...)
 */
@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  create(
    @CurrentUser('userId') userId: number,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.categoriesService.create(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('userId') userId: number) {
    return this.categoriesService.findAll(userId);
  }

  /**
   * @Param('id', ParseIntPipe) converts the string route param to a number.
   * If "abc" is passed, ParseIntPipe returns 400 automatically.
   * Like Laravel's route model binding type safety.
   */
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
  ) {
    return this.categoriesService.findOne(id, userId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, userId, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
  ) {
    return this.categoriesService.remove(id, userId);
  }
}
