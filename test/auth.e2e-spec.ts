import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types.js';
import * as argon2 from 'argon2';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * E2e tests for auth endpoints.
 *
 * We import the real AppModule (all modules, guards, pipes) but
 * override PrismaService with a mock — no database needed.
 *
 * This is like Laravel Feature Tests that use RefreshDatabase,
 * but here we mock instead of using a test DB.
 *
 * The global ValidationPipe is set here because main.ts doesn't
 * run in tests (the testing skill's key rule).
 */
describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  // In-memory "database" for the test
  const users: Array<{
    id: number;
    email: string;
    name: string;
    passwordHash: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  let nextId = 1;

  const mockPrisma = {
    user: {
      findUnique: vi.fn().mockImplementation(({ where }) => {
        if (where.email) return users.find((u) => u.email === where.email) ?? null;
        if (where.id) return users.find((u) => u.id === where.id) ?? null;
        return null;
      }),
      create: vi.fn().mockImplementation(({ data }) => {
        const user = {
          id: nextId++,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        users.push(user);
        return user;
      }),
    },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  };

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

    // Reproduce the same setup as main.ts (pipes don't apply automatically)
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    users.length = 0;
    nextId = 1;
    vi.clearAllMocks();
  });

  describe('POST /auth/register', () => {
    it('should register a new user and return a token (201)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'Password123', name: 'Test' })
        .expect(201);

      expect(res.body).toHaveProperty('access_token');
      expect(typeof res.body.access_token).toBe('string');
    });

    it('should return 409 if email is already taken', async () => {
      // Register once
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'dup@example.com', password: 'Password123', name: 'User1' })
        .expect(201);

      // Register again with same email
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'dup@example.com', password: 'Password123', name: 'User2' })
        .expect(409);
    });

    it('should return 400 for invalid email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'not-an-email', password: 'Password123', name: 'Test' })
        .expect(400);
    });

    it('should return 400 for short password', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'short', name: 'Test' })
        .expect(400);
    });

    it('should return 400 for missing fields', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({})
        .expect(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      // Seed a user
      const hash = await argon2.hash('Password123');
      users.push({
        id: nextId++,
        email: 'login@example.com',
        name: 'Login User',
        passwordHash: hash,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    it('should return a token for valid credentials (200)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'login@example.com', password: 'Password123' })
        .expect(200);

      expect(res.body).toHaveProperty('access_token');
    });

    it('should return 401 for wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'login@example.com', password: 'WrongPassword' })
        .expect(401);
    });

    it('should return 401 for non-existent email', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password: 'Password123' })
        .expect(401);
    });
  });

  describe('GET /auth/me', () => {
    it('should return 401 without a token', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .expect(401);
    });

    it('should return the user profile with a valid token', async () => {
      // Register to get a token
      const registerRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'me@example.com', password: 'Password123', name: 'Me' })
        .expect(201);

      const { access_token } = registerRes.body;

      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${access_token}`)
        .expect(200);

      expect(meRes.body).toHaveProperty('email', 'me@example.com');
      expect(meRes.body).toHaveProperty('name', 'Me');
      expect(meRes.body).not.toHaveProperty('passwordHash');
    });
  });
});
