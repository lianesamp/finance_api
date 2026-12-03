import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Unit tests for CategoriesService.
 *
 * We mock PrismaService to test the ownership pattern:
 * - findOne returns 404 if the category doesn't exist
 * - findOne returns 404 if the category belongs to another user
 *   (we never reveal that a resource exists for another user)
 *
 * Like testing a Laravel service with a mocked Repository.
 */
describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: {
    category: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      category: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe('create', () => {
    it('should create a category with the given userId', async () => {
      const dto = { name: 'Food', color: '#FF0000' };
      prisma.category.create.mockResolvedValue({ id: 1, ...dto, userId: 1 });

      const result = await service.create(1, dto);

      expect(result).toEqual({ id: 1, ...dto, userId: 1 });
      expect(prisma.category.create).toHaveBeenCalledWith({
        data: { ...dto, userId: 1 },
      });
    });
  });

  describe('findAll', () => {
    it('should return only categories for the given user', async () => {
      prisma.category.findMany.mockResolvedValue([
        { id: 1, name: 'Food', userId: 1 },
      ]);

      const result = await service.findAll(1);

      expect(result).toHaveLength(1);
      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { userId: 1 },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the category if it belongs to the user', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: 1,
        name: 'Food',
        userId: 1,
      });

      const result = await service.findOne(1, 1);

      expect(result.name).toBe('Food');
    });

    it('should throw NotFoundException if category does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if category belongs to another user', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: 1,
        name: 'Food',
        userId: 2, // different user
      });

      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update after verifying ownership', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Food', userId: 1 });
      prisma.category.update.mockResolvedValue({ id: 1, name: 'Groceries', userId: 1 });

      const result = await service.update(1, 1, { name: 'Groceries' });

      expect(result.name).toBe('Groceries');
    });

    it('should throw NotFoundException if not owned by user', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Food', userId: 2 });

      await expect(service.update(1, 1, { name: 'Groceries' })).rejects.toThrow(NotFoundException);
      expect(prisma.category.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete after verifying ownership', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Food', userId: 1 });
      prisma.category.delete.mockResolvedValue({ id: 1 });

      await service.remove(1, 1);

      expect(prisma.category.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw NotFoundException if not owned by user', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Food', userId: 2 });

      await expect(service.remove(1, 1)).rejects.toThrow(NotFoundException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });
  });
});
