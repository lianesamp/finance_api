import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard — a reusable guard that protects routes.
 *
 * Usage:  @UseGuards(JwtAuthGuard)
 * Laravel: ->middleware('auth:sanctum')
 *
 * AuthGuard('jwt') tells Passport to use the 'jwt' strategy
 * (our JwtStrategy) to validate the request. If the token is
 * missing or invalid, it throws UnauthorizedException (401).
 *
 * We extend it into a named class so we can reference it easily
 * across controllers: @UseGuards(JwtAuthGuard)
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
