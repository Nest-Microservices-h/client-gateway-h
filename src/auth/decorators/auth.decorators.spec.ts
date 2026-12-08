import { ExecutionContext, InternalServerErrorException } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { Request } from 'express';
import { Token, User } from './index';

interface CustomParameterMetadata {
  index: number;
  data: unknown;
  factory: (data: unknown, context: ExecutionContext) => unknown;
}

class DecoratorTestController {
  handler(@User() user: unknown, @Token() token: unknown) {
    return { user, token };
  }
}

describe('Auth parameter decorators', () => {
  const getFactory = (parameterIndex: number) => {
    const metadata = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      DecoratorTestController,
      'handler',
    ) as Record<string, CustomParameterMetadata>;

    return Object.values(metadata).find(
      (parameter) => parameter.index === parameterIndex,
    );
  };

  const createContext = (request: Partial<Request>) =>
    ({
      switchToHttp: () => ({ getRequest: () => request }),
    }) as ExecutionContext;

  it('returns the authenticated user from the request', () => {
    const user = { id: 'user-id' };
    const parameter = getFactory(0);

    expect(parameter?.factory(parameter.data, createContext({ user }))).toBe(
      user,
    );
  });

  it('throws when the authenticated user is missing from the request', () => {
    const parameter = getFactory(0);

    expect(() => parameter?.factory(parameter.data, createContext({}))).toThrow(
      InternalServerErrorException,
    );
  });

  it('returns the verified token from the request', () => {
    const parameter = getFactory(1);

    expect(
      parameter?.factory(
        parameter.data,
        createContext({ token: 'verified-token' }),
      ),
    ).toBe('verified-token');
  });

  it('throws when the verified token is missing from the request', () => {
    const parameter = getFactory(1);

    expect(() => parameter?.factory(parameter.data, createContext({}))).toThrow(
      'Token not found in request. (AuthGuard) called?',
    );
  });
});
