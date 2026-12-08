import { ExecutionContext, InternalServerErrorException } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common/decorators/http/index.js';

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    if (!request.user)
      throw new InternalServerErrorException(
        'User not found in request. (AuthGuard) called?',
      );

    return request.user;
  },
);
