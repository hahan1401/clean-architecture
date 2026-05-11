import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UserEntity } from '../users/user.entity';
import { UsersService } from '../users/users.service';

interface FacebookProfile {
  id: string;
  name: string;
  email?: string;
  picture?: { data: { url: string } };
}

interface JwtPayload {
  sub: string;
  facebookUserId: string;
  username: string;
}

@Injectable()
export class AuthService {
  private readonly refreshTokenExpiresIn =
    (process.env.JWT_REFRESH_EXPIRES_IN as unknown as number) ||
    1000 * 60 * 60 * 24 * 30; // 30 days

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async facebookLogin(accessToken: string) {
    // if (!accessToken) {
    //   throw new UnauthorizedException('Facebook access token is required');
    // }

    // const fbRes = await fetch(
    //   `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${accessToken}`,
    // );

    // if (!fbRes.ok) {
    //   throw new UnauthorizedException('Invalid Facebook access token');
    // }

    // const profile = (await fbRes.json()) as FacebookProfile;

    // let user = await this.usersRepository.findOne({
    //   where: { facebookUserId: profile.id },
    // });

    // if (!user) {
    //   user = this.usersRepository.create({
    //     facebookUserId: profile.id,
    //     name: profile.name,
    //     email: profile.email ?? null,
    //     avatarUrl: profile.picture?.data?.url ?? null,
    //   });
    // } else {
    //   user.name = profile.name;
    //   user.email = profile.email ?? user.email;
    //   user.avatarUrl = profile.picture?.data?.url ?? user.avatarUrl;
    // }

    const createUserDto: CreateUserDto = {
      facebookUserId: 'fb-123',
      username: 'Pickle Player',
      email: 'hanvietha141@gmail.com',
      avatarUrl: null,
      bio: null,
      skillLevel: 3,
    };

    const user = await this.usersService.createUser(createUserDto);
    return this.issueTokenPair(user);
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.getUserById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!this.jwtService.verify(refreshToken)) {
      throw new UnauthorizedException('Refresh token is invalid');
    }

    return this.issueTokenPair(user);
  }

  async getProfile(userId: string): Promise<UserResponseDto | null> {
    return this.usersService.getUserById(userId);
  }

  private async issueTokenPair(user: UserResponseDto) {
    const payload: JwtPayload = {
      sub: user.id,
      facebookUserId: user.facebookUserId,
      username: user.username,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync<JwtPayload>(payload, {
        expiresIn: this.refreshTokenExpiresIn,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
