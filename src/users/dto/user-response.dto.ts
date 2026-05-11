import { UserEntity } from '../user.entity';

export class UserResponseDto {
  id: string;
  facebookUserId: string;
  email: string | null;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  skillLevel: number;
  createdAt: Date;

  static fromEntity(user: UserEntity): UserResponseDto {
    return {
      id: user.id,
      facebookUserId: user.facebookUserId,
      email: user.email,
      username: user.username,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      skillLevel: Number(user.skillLevel),
      createdAt: user.createdAt,
    };
  }
}
