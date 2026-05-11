import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async createUser(input: CreateUserDto): Promise<UserEntity> {
    const user = this.usersRepository.create({
      facebookUserId: input.facebookUserId,
      email: input.email ?? null,
      passwordHash: input.passwordHash ?? null,
      username: input.username,
      avatarUrl: input.avatarUrl ?? null,
      bio: input.bio ?? null,
      skillLevel: input.skillLevel,
    });

    return this.usersRepository.save(user);
  }

  async getUserById(id: string): Promise<UserResponseDto | null> {
    const user = await this.usersRepository.findOne({ where: { id } });

    if (!user) {
      return null;
    }

    return UserResponseDto.fromEntity(user);
  }

  async getUserByFacebookUserId(
    facebookUserId: string,
  ): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { facebookUserId } });
  }
}
