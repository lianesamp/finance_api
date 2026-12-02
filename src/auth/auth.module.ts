import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';

/**
 * AuthModule wires together authentication.
 *
 * Key concept: JwtModule.registerAsync()
 * We use "registerAsync" (not "register") because we need to read
 * env variables at runtime via ConfigService. The "useFactory" function
 * receives injected dependencies and returns the config.
 *
 * Laravel comparison: like configuring the jwt guard in config/auth.php,
 * where the secret comes from config('jwt.secret') — which reads .env.
 *
 * "imports: [UsersModule]" makes UsersService available here.
 * Like importing a ServiceProvider so its bindings are accessible.
 */
@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN', '7d') as StringValue,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
