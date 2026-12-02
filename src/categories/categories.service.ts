import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: { ...dto, userId },
    });
  }

  async findAll(userId: number) {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Find a category by ID, ensuring it belongs to the current user.
   * Returns 404 if it doesn't exist OR doesn't belong to the user.
   * This is the ownership pattern — we never reveal that a resource
   * exists for another user. Like using a Policy + findOrFail in Laravel.
   */
  async findOne(id: number, userId: number) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category || category.userId !== userId) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async update(id: number, userId: number, dto: UpdateCategoryDto) {
    // Verify ownership first
    await this.findOne(id, userId);

    return this.prisma.category.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number, userId: number) {
    // Verify ownership first
    await this.findOne(id, userId);

    return this.prisma.category.delete({ where: { id } });
  }
}
