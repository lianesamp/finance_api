import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

/**
 * JwtStrategy tells Passport HOW to validate a JWT.
 *
 * Laravel comparison: this is like configuring the 'api' guard driver
 * in config/auth.php. Sanctum reads the token from the header, verifies it,
 * and attaches the user to the request. JwtStrategy does the same thing:
 *
 * 1. jwtFromRequest → where to find the token (Authorization: Bearer ...)
 * 2. secretOrKey    → the secret to verify the signature
 * 3. validate()     → what to attach to request.user after verification
 *
 * PassportStrategy(Strategy, 'jwt') registers this as the 'jwt' strategy.
 * The second arg 'jwt' is the strategy name — referenced in AuthGuard('jwt').
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Safe to assert: Joi validates JWT_SECRET exists at startup
      secretOrKey: config.get<string>('JWT_SECRET')!,
    });
  }

  /**
   * Called AFTER the JWT is verified. The return value is attached
   * to request.user. Like what Sanctum puts in $request->user().
   *
   * payload = the decoded JWT: { sub: 1, email: "...", iat: ..., exp: ... }
   */
  validate(payload: { sub: number; email: string }) {
    return { userId: payload.sub, email: payload.email };
  }
}
