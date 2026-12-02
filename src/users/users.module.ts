import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';

/**
 * UsersModule has no controller — it's an internal module.
 * It exports UsersService so AuthModule can import and use it.
 *
 * Laravel comparison: like a UserRepository class bound in a
 * Service Provider, used by AuthController but not exposed as routes.
 */
@Module({
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
