import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /stats/summary?month=YYYY-MM
   * Returns total income, total expenses, and balance for a month.
   *
   * Laravel equivalent:
   *   Transaction::where('user_id', $userId)
   *     ->whereBetween('date', [$start, $end])
   *     ->selectRaw("type, SUM(amount) as total")
   *     ->groupBy('type')
   *     ->get();
   */
  async getSummary(userId: number, month: string) {
    const { start, end } = this.monthRange(month);

    const result = await this.prisma.transaction.groupBy({
      by: ['type'],
      where: { userId, date: { gte: start, lt: end } },
      _sum: { amount: true },
    });

    const income = result.find((r) => r.type === 'income')?._sum.amount ?? 0;
    const expenses = result.find((r) => r.type === 'expense')?._sum.amount ?? 0;

    return {
      income,
      expenses,
      balance: income - expenses,
    };
  }

  /**
   * GET /stats/by-category?month=YYYY-MM
   * Returns expense spending per category (for the donut chart).
   *
   * Laravel equivalent:
   *   Transaction::where('user_id', $userId)
   *     ->where('type', 'expense')
   *     ->whereBetween('date', [$start, $end])
   *     ->selectRaw("category_id, SUM(amount) as total")
   *     ->groupBy('category_id')
   *     ->with('category:id,name,icon,color')
   *     ->get();
   */
  async getByCategory(userId: number, month: string) {
    const { start, end } = this.monthRange(month);

    // groupBy doesn't support include/join, so we do two queries
    const spending = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: 'expense',
        date: { gte: start, lt: end },
      },
      _sum: { amount: true },
    });

    if (spending.length === 0) return [];

    // Fetch category details
    const categories = await this.prisma.category.findMany({
      where: {
        id: { in: spending.map((s) => s.categoryId) },
      },
    });

    const categoryMap = new Map(categories.map((c) => [c.id, c]));

    return spending
      .map((s) => {
        const category = categoryMap.get(s.categoryId);
        return {
          categoryId: s.categoryId,
          categoryName: category?.name ?? 'Unknown',
          categoryIcon: category?.icon ?? 'help',
          categoryColor: category?.color ?? '#999999',
          amount: s._sum.amount ?? 0,
        };
      })
      .sort((a: { amount: number }, b: { amount: number }) => b.amount - a.amount);
  }

  /**
   * GET /stats/monthly?months=6
   * Returns income vs expenses per month for the bar chart.
   *
   * Uses raw SQL because Prisma groupBy can't group by a date
   * truncation (year-month). Like DB::select() in Laravel.
   */
  async getMonthly(userId: number, months: number = 6) {
    const start = new Date();
    start.setMonth(start.getMonth() - months + 1);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const result = await this.prisma.$queryRaw<
      { month: string; type: string; total: bigint }[]
    >`
      SELECT
        to_char(date, 'YYYY-MM') as month,
        type::text,
        SUM(amount) as total
      FROM transactions
      WHERE user_id = ${userId}
        AND date >= ${start}
      GROUP BY month, type
      ORDER BY month ASC
    `;

    // Pivot: group by month, with income and expenses as separate fields
    const monthMap = new Map<string, { income: number; expenses: number }>();

    for (const row of result) {
      const existing = monthMap.get(row.month) ?? { income: 0, expenses: 0 };
      if (row.type === 'income') {
        existing.income = Number(row.total);
      } else {
        existing.expenses = Number(row.total);
      }
      monthMap.set(row.month, existing);
    }

    return Array.from(monthMap.entries()).map(([month, data]) => ({
      month,
      income: data.income,
      expenses: data.expenses,
      balance: data.income - data.expenses,
    }));
  }

  private monthRange(month: string) {
    const start = new Date(`${month}-01`);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    return { start, end };
  }
}
