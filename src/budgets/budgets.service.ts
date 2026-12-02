import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';
import { UpdateBudgetDto } from './dto/update-budget.dto.js';

@Injectable()
export class BudgetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(userId: number, dto: CreateBudgetDto) {
    // Verify category ownership
    await this.categoriesService.findOne(dto.categoryId, userId);

    try {
      return await this.prisma.budget.create({
        data: { userId, ...dto },
        include: { category: true },
      });
    } catch (error) {
      /**
       * Prisma error P2002 = unique constraint violation.
       * Our schema has @@unique([categoryId, month]), so this fires
       * when a budget already exists for that category + month.
       *
       * Laravel equivalent: catching QueryException with SQLSTATE 23505
       * and returning a user-friendly error instead of a 500.
       *
       *   try { Budget::create(...); }
       *   catch (QueryException $e) {
       *       if ($e->getCode() === '23505') abort(409, '...');
       *   }
       */
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A budget already exists for this category and month',
        );
      }
      throw error;
    }
  }

  async findAll(userId: number) {
    return this.prisma.budget.findMany({
      where: { userId },
      include: { category: true },
      orderBy: [{ month: 'desc' }, { category: { name: 'asc' } }],
    });
  }

  async findOne(id: number, userId: number) {
    const budget = await this.prisma.budget.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!budget || budget.userId !== userId) {
      throw new NotFoundException('Budget not found');
    }
    return budget;
  }

  async update(id: number, userId: number, dto: UpdateBudgetDto) {
    await this.findOne(id, userId);

    return this.prisma.budget.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  async remove(id: number, userId: number) {
    await this.findOne(id, userId);
    return this.prisma.budget.delete({ where: { id } });
  }

  /**
   * Budget status: for each budget in a month, return spent vs limit.
   * This will be called from the controller in Step 11.
   */
  async getStatus(userId: number, month: string) {
    const start = new Date(`${month}-01`);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    // 1. Get all budgets for the user + month
    const budgets = await this.prisma.budget.findMany({
      where: { userId, month },
      include: { category: true },
    });

    if (budgets.length === 0) return [];

    // 2. Get actual spending per category for that month
    const spending = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: 'expense',
        date: { gte: start, lt: end },
        categoryId: { in: budgets.map((b) => b.categoryId) },
      },
      _sum: { amount: true },
    });

    // 3. Build a map of categoryId → spent amount
    const spentMap = new Map(
      spending.map((s) => [s.categoryId, s._sum.amount ?? 0]),
    );

    // 4. Merge: for each budget, attach spent and percentage
    return budgets.map((budget) => {
      const spent = spentMap.get(budget.categoryId) ?? 0;
      return {
        budgetId: budget.id,
        categoryId: budget.categoryId,
        categoryName: budget.category.name,
        categoryIcon: budget.category.icon,
        categoryColor: budget.category.color,
        limit: budget.limit,
        spent,
        remaining: budget.limit - spent,
        percentage: budget.limit > 0
          ? Math.round((spent / budget.limit) * 10000) / 100
          : 0,
      };
    });
  }
}
