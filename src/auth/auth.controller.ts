import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from 'src/decorators/user.decorator';
import { Public } from 'src/decorators/publicApi.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('me')
  @Public()
  async facebookLoginFromMobile(@Body('accessToken') accessToken: string) {
    return this.authService.facebookLogin(accessToken);
  }

  @HttpCode(HttpStatus.OK)
  @Get('me')
  async getProfile(@User() user: any) {
    return this.authService.getProfile(user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }
}
