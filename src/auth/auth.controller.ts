import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

/**
 * AuthController handles /auth/* routes.
 *
 * Laravel equivalent:
 *   Route::post('/auth/register', [AuthController::class, 'register']);
 *   Route::post('/auth/login', [AuthController::class, 'login']);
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

  @HttpCode(HttpStatus.OK) // Login returns 200, not 201
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
