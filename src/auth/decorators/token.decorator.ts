import { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common/decorators/http/index.js';
import {} from '@nestjs/core';

export const Token = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    if (!request.token)
      throw new Error('Token not found in request. (AuthGuard) called?');

    return request.token;
  },
);
