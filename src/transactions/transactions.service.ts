import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';
import { FilterTransactionsDto } from './dto/filter-transactions.dto.js';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(userId: number, dto: CreateTransactionDto) {
    // Verify the category belongs to this user (cross-resource validation)
    await this.categoriesService.findOne(dto.categoryId, userId);

    return this.prisma.transaction.create({
      data: {
        userId,
        categoryId: dto.categoryId,
        description: dto.description,
        amount: dto.amount,
        type: dto.type,
        date: new Date(dto.date),
      },
      include: { category: true },
    });
  }

  /**
   * List transactions with dynamic filters and pagination.
   *
   * Laravel comparison — this is like Eloquent's ->when() chaining:
   *   Transaction::query()
   *     ->where('user_id', $userId)
   *     ->when($month, fn($q) => $q->whereBetween('date', [...]))
   *     ->when($categoryId, fn($q) => $q->where('category_id', $categoryId))
   *     ->when($type, fn($q) => $q->where('type', $type))
   *     ->when($search, fn($q) => $q->where('description', 'ilike', "%$search%"))
   *     ->orderBy($sort, $order)
   *     ->paginate($limit);
   *
   * In Prisma, we build a `where` object conditionally instead of chaining.
   */
  async findAll(userId: number, filters: FilterTransactionsDto) {
    const {
      month,
      categoryId,
      type,
      search,
      sort = 'date',
      order = 'desc',
      page = 1,
      limit = 20,
    } = filters;

    // Build the where clause dynamically
    const where: Prisma.TransactionWhereInput = { userId };

    if (month) {
      const start = new Date(`${month}-01`);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      where.date = { gte: start, lt: end };
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (type) {
      where.type = type;
    }

    if (search) {
      where.description = { contains: search, mode: 'insensitive' };
    }

    // Run count + data in parallel for efficiency
    const [total, data] = await this.prisma.$transaction([
      this.prisma.transaction.count({ where }),
      this.prisma.transaction.findMany({
        where,
        include: { category: true },
        orderBy: { [sort]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number, userId: number) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!transaction || transaction.userId !== userId) {
      throw new NotFoundException('Transaction not found');
    }
    return transaction;
  }

  async update(id: number, userId: number, dto: UpdateTransactionDto) {
    await this.findOne(id, userId);

    // If updating categoryId, verify ownership
    if (dto.categoryId) {
      await this.categoriesService.findOne(dto.categoryId, userId);
    }

    return this.prisma.transaction.update({
      where: { id },
      data: {
        ...dto,
        date: dto.date ? new Date(dto.date) : undefined,
      },
      include: { category: true },
    });
  }

  async remove(id: number, userId: number) {
    await this.findOne(id, userId);
    return this.prisma.transaction.delete({ where: { id } });
  }
}
