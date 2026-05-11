export class CreateUserDto {
  facebookUserId: string;
  email?: string | null;
  passwordHash?: string | null;
  username: string;
  avatarUrl?: string | null;
  bio?: string | null;
  skillLevel?: number;
}
