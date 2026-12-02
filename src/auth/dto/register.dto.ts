import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * RegisterDto — validates the request body for POST /auth/register.
 *
 * Laravel equivalent (Form Request):
 *   public function rules() {
 *       return [
 *           'email' => 'required|email',
 *           'password' => 'required|string|min:8',
 *           'name' => 'required|string',
 *       ];
 *   }
 *
 * In NestJS, each decorator IS a validation rule.
 * The global ValidationPipe reads these decorators automatically.
 */
export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;
}
