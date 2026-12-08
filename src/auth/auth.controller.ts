import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  Body,
  Controller,
  Get,
  Inject,
  Logger,
  Post,
  UseGuards,
} from '@nestjs/common';
import { catchError } from 'rxjs';

import { NATS_SERVICE } from '@/config';
import { LoginUserDto, RegisterUserDto } from './dto';
import { AuthGuard } from './guards/auth.guard';
import { Token, User } from './decorators';
import type { CurrentUser } from './interfaces/current-user.interface';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(Controller.name);

  constructor(@Inject(NATS_SERVICE) private readonly authClient: ClientProxy) {}

  @Post('register')
  registerUser(@Body() registerUserDto: RegisterUserDto) {
    return this.authClient.send('auth.register.user', registerUserDto).pipe(
      catchError((err) => {
        this.logger.log(err);
        throw new RpcException(err);
      }),
    );
  }

  @Post('login')
  loginUser(@Body() loginUserDto: LoginUserDto) {
    return this.authClient.send('auth.login.user', loginUserDto).pipe(
      catchError((err) => {
        this.logger.log(err);
        throw new RpcException(err);
      }),
    );
  }

  @UseGuards(AuthGuard)
  @Get('verify')
  verifyTokenUser(@User() user: CurrentUser, @Token() token: string) {
    return { user, token };
    // return this.authClient.send('auth.verify.token', token).pipe(
    //   catchError((err) => {
    //     this.logger.log(err);
    //     throw new RpcException(err);
    //   }),
    // );
  }
}
