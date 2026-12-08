import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request } from 'express';
import { jest } from '@jest/globals';
import { of, throwError } from 'rxjs';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  let client: ClientProxy;
  let guard: AuthGuard;

  const createContext = (
    authorization?: string,
    request: Record<string, unknown> = {},
  ) => {
    const httpRequest = {
      ...request,
      headers: authorization ? { authorization } : {},
    } as Request;

    return {
      context: {
        switchToHttp: () => ({ getRequest: () => httpRequest }),
      } as ExecutionContext,
      request: httpRequest,
    };
  };

  beforeEach(() => {
    client = { send: jest.fn() } as unknown as ClientProxy;
    guard = new AuthGuard(client);
  });

  it('rejects requests without a bearer token', async () => {
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('No token provided'),
    );
    expect(client.send).not.toHaveBeenCalled();
  });

  it('rejects authorization headers that do not use the Bearer scheme', async () => {
    const { context } = createContext('Basic credentials');

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('No token provided'),
    );
    expect(client.send).not.toHaveBeenCalled();
  });

  it('verifies the bearer token and stores the returned user and token on the request', async () => {
    const { context, request } = createContext('Bearer access-token');
    const user = { id: 'user-id' };
    client.send = jest
      .fn()
      .mockReturnValue(of({ user, token: 'refreshed-token' }));

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(client.send).toHaveBeenCalledWith(
      'auth.verify.token',
      'access-token',
    );
    expect(request.user).toEqual(user);
    expect(request.token).toBe('refreshed-token');
  });

  it('rejects tokens that fail verification', async () => {
    const { context } = createContext('Bearer invalid-token');
    client.send = jest
      .fn()
      .mockReturnValue(throwError(() => new Error('Verification failed')));

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Invalid token'),
    );
  });
});
