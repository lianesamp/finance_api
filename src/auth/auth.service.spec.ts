import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';

/**
 * Unit tests for AuthService.
 *
 * We mock UsersService and JwtService so no database or real JWT
 * signing is needed. This is like testing a Laravel service with
 * Mockery — isolate the class under test from its dependencies.
 */
describe('AuthService', () => {
  let authService: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let jwtService: { signAsync: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    // Create mock implementations (like Mockery::mock in Laravel)
    usersService = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
    };

    jwtService = {
      signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    const dto = { email: 'test@example.com', password: 'Password123', name: 'Test User' };

    it('should create a user and return a token', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ id: 1, email: dto.email });

      const result = await authService.register(dto);

      expect(result).toEqual({ access_token: 'mock-jwt-token' });
      expect(usersService.findByEmail).toHaveBeenCalledWith(dto.email);
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: dto.email, name: dto.name }),
      );
      // Verify password was hashed (not stored raw)
      const createCall = usersService.create.mock.calls[0][0];
      expect(createCall.passwordHash).toBeDefined();
      expect(createCall.passwordHash).not.toBe(dto.password);
    });

    it('should throw ConflictException if email already exists', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 1, email: dto.email });

      await expect(authService.register(dto)).rejects.toThrow(ConflictException);
      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const dto = { email: 'test@example.com', password: 'Password123' };

    it('should return a token for valid credentials', async () => {
      const hash = await argon2.hash(dto.password);
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: dto.email,
        passwordHash: hash,
      });

      const result = await authService.login(dto);

      expect(result).toEqual({ access_token: 'mock-jwt-token' });
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 1, email: dto.email });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(authService.login(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is wrong', async () => {
      const hash = await argon2.hash('DifferentPassword');
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: dto.email,
        passwordHash: hash,
      });

      await expect(authService.login(dto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getMe', () => {
    it('should return user profile without passwordHash', async () => {
      usersService.findById.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        name: 'Test User',
        passwordHash: 'secret-hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await authService.getMe(1);

      expect(result).toHaveProperty('email', 'test@example.com');
      expect(result).toHaveProperty('name', 'Test User');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw NotFoundException if user does not exist', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(authService.getMe(999)).rejects.toThrow(NotFoundException);
    });
  });
});
