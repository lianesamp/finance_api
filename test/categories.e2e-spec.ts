import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * E2e tests for the categories CRUD routes.
 *
 * We test:
 * - Auth protection (401 without token)
 * - Validation (400 for invalid data)
 * - Full CRUD lifecycle (201 → 200 → 200 → 200)
 * - Ownership (404 for another user's category)
 *
 * Like Laravel Feature Tests with $this->actingAs($user)->postJson(...)
 */
describe('Categories (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  // In-memory "database"
  const categories: Array<{
    id: number;
    name: string;
    icon: string;
    color: string;
    userId: number;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  let nextId = 1;

  // Also need a mock user for JWT strategy validation
  const mockUsers = [
    { id: 1, email: 'user1@example.com', name: 'User1', passwordHash: 'hash', createdAt: new Date(), updatedAt: new Date() },
    { id: 2, email: 'user2@example.com', name: 'User2', passwordHash: 'hash', createdAt: new Date(), updatedAt: new Date() },
  ];

  const mockPrisma = {
    user: {
      findUnique: vi.fn().mockImplementation(({ where }) => {
        if (where.email) return mockUsers.find((u) => u.email === where.email) ?? null;
        if (where.id) return mockUsers.find((u) => u.id === where.id) ?? null;
        return null;
      }),
    },
    category: {
      create: vi.fn().mockImplementation(({ data }) => {
        const cat = {
          id: nextId++,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        categories.push(cat);
        return cat;
      }),
      findMany: vi.fn().mockImplementation(({ where }) => {
        return categories
          .filter((c) => c.userId === where.userId)
          .sort((a, b) => a.name.localeCompare(b.name));
      }),
      findUnique: vi.fn().mockImplementation(({ where }) => {
        return categories.find((c) => c.id === where.id) ?? null;
      }),
      update: vi.fn().mockImplementation(({ where, data }) => {
        const cat = categories.find((c) => c.id === where.id);
        if (!cat) return null;
        Object.assign(cat, data);
        return cat;
      }),
      delete: vi.fn().mockImplementation(({ where }) => {
        const idx = categories.findIndex((c) => c.id === where.id);
        if (idx === -1) return null;
        const [removed] = categories.splice(idx, 1);
        return removed;
      }),
    },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  };

  /** Helper: sign a JWT for a test user */
  function tokenFor(userId: number, email: string): string {
    return jwtService.sign({ sub: userId, email });
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();

    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    categories.length = 0;
    nextId = 1;
    vi.clearAllMocks();
  });

  const validCategory = { name: 'Food', icon: 'restaurant', color: '#FF5722' };

  describe('POST /categories', () => {
    it('should return 401 without a token', async () => {
      await request(app.getHttpServer())
        .post('/categories')
        .send(validCategory)
        .expect(401);
    });

    it('should create a category (201)', async () => {
      const token = tokenFor(1, 'user1@example.com');

      const res = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send(validCategory)
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Food');
      expect(res.body.userId).toBe(1);
    });

    it('should return 400 for invalid color format', async () => {
      const token = tokenFor(1, 'user1@example.com');

      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Food', icon: 'restaurant', color: 'not-a-hex' })
        .expect(400);
    });

    it('should return 400 for missing required fields', async () => {
      const token = tokenFor(1, 'user1@example.com');

      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Food' }) // missing icon and color
        .expect(400);
    });
  });

  describe('GET /categories', () => {
    it('should return only the current user\'s categories', async () => {
      const token = tokenFor(1, 'user1@example.com');

      // Seed categories for two users
      categories.push(
        { id: 1, name: 'Food', icon: 'restaurant', color: '#FF5722', userId: 1, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, name: 'Other', icon: 'help', color: '#000000', userId: 2, createdAt: new Date(), updatedAt: new Date() },
      );

      const res = await request(app.getHttpServer())
        .get('/categories')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe('Food');
    });
  });

  describe('GET /categories/:id', () => {
    it('should return 404 for another user\'s category', async () => {
      const token = tokenFor(1, 'user1@example.com');
      categories.push(
        { id: 1, name: 'Other User Cat', icon: 'help', color: '#000000', userId: 2, createdAt: new Date(), updatedAt: new Date() },
      );

      await request(app.getHttpServer())
        .get('/categories/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });
  });

  describe('PATCH /categories/:id', () => {
    it('should update an owned category', async () => {
      const token = tokenFor(1, 'user1@example.com');
      categories.push(
        { id: 1, name: 'Food', icon: 'restaurant', color: '#FF5722', userId: 1, createdAt: new Date(), updatedAt: new Date() },
      );

      const res = await request(app.getHttpServer())
        .patch('/categories/1')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Groceries' })
        .expect(200);

      expect(res.body.name).toBe('Groceries');
    });
  });

  describe('DELETE /categories/:id', () => {
    it('should delete an owned category', async () => {
      const token = tokenFor(1, 'user1@example.com');
      categories.push(
        { id: 1, name: 'Food', icon: 'restaurant', color: '#FF5722', userId: 1, createdAt: new Date(), updatedAt: new Date() },
      );

      await request(app.getHttpServer())
        .delete('/categories/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(categories).toHaveLength(0);
    });
  });
});
