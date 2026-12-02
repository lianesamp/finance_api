import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

/**
 * AuthController handles /auth/* routes.
 *
 * @Controller('auth') sets the route prefix — like Route::prefix('auth').
 * @Post('register') maps to POST /auth/register.
 *
 * The DTO parameter (@Body() dto: RegisterDto) automatically triggers
 * validation via the global ValidationPipe. If validation fails,
 * NestJS returns 400 with error details — no try/catch needed.
 * Like a Form Request that auto-validates before the method runs.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /**
   * GET /auth/me — returns the authenticated user's profile.
   *
   * @UseGuards(JwtAuthGuard) = ->middleware('auth:sanctum')
   * @CurrentUser()           = $request->user()
   *
   * The guard runs first: if no valid JWT, returns 401.
   * If valid, Passport attaches { userId, email } to the request,
   * and @CurrentUser() extracts it into the method parameter.
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMe(@CurrentUser() user: { userId: number; email: string }) {
    return this.authService.getMe(user.userId);
  }
}
