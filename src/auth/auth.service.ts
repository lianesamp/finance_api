import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

/**
 * AuthService handles registration, login, and JWT signing.
 *
 * Laravel comparison:
 * - Hash::make($password)       → argon2.hash(password)
 * - Hash::check($pw, $hash)     → argon2.verify(hash, password)
 * - auth()->attempt($credentials) → this.login(dto)
 * - $user->createToken('api')   → this.signToken(userId, email)
 *
 * Dependencies are injected via the constructor — NestJS reads
 * the types and resolves them from the DI container, exactly like
 * Laravel's constructor injection in a controller or service.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if email already exists (like unique rule in Form Request)
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    // Hash password with argon2 (like Hash::make in Laravel)
    const passwordHash = await argon2.hash(dto.password);

    // Create user
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
    });

    // Return JWT (like $user->createToken('api')->plainTextToken)
    return this.signToken(user.id, user.email);
  }

  async login(dto: LoginDto) {
    // Find user by email
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password (like Hash::check in Laravel)
    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.signToken(user.id, user.email);
  }

  async getMe(userId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Return user WITHOUT passwordHash.
    // Like Eloquent's $hidden = ['password'] — but explicit per query.
    const { passwordHash, ...profile } = user;
    return profile;
  }

  private async signToken(userId: number, email: string) {
    // The JWT payload — what gets encoded in the token
    const payload = { sub: userId, email };

    const access_token = await this.jwtService.signAsync(payload);

    return { access_token };
  }
}
