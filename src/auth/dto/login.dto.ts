import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * LoginDto — validates POST /auth/login body.
 *
 * Laravel equivalent:
 *   'email' => 'required|email',
 *   'password' => 'required|string|min:8',
 */
export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
