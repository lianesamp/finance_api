import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/**
 * @CurrentUser() — custom parameter decorator to get the authenticated user.
 *
 * Usage:  @CurrentUser() user: { userId: number; email: string }
 * Laravel: $request->user()  or  auth()->user()
 *
 * After JwtAuthGuard runs, Passport attaches the validated user
 * (from JwtStrategy.validate()) to request.user. This decorator
 * extracts it cleanly so you don't have to write @Req() req
 * and access req.user manually.
 *
 * createParamDecorator() lets you define custom parameter decorators.
 * The 'data' param allows field extraction: @CurrentUser('userId')
 * would return just the userId. No direct Laravel equivalent —
 * closest is auth()->id() vs auth()->user().
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request.user as { userId: number; email: string };

    // If a specific field is requested: @CurrentUser('userId')
    return data ? user[data as keyof typeof user] : user;
  },
);
