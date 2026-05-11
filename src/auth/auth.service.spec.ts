import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthService } from './auth.service';
import { UserEntity } from '../users/user.entity';
import { JwtService } from '@nestjs/jwt';

const mockJson = jest.fn();

global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  json: mockJson,
}) as typeof fetch;

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: jest.Mocked<Repository<UserEntity>>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    usersRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<Repository<UserEntity>>;

    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: usersRepository,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    mockJson.mockReset();
    (global.fetch as jest.Mock).mockClear();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('issues access and refresh tokens on facebook login', async () => {
    const profile = {
      id: 'fb-123',
      username: 'Pickle Player',
      email: 'player@example.com',
      picture: { data: { url: 'https://example.com/avatar.png' } },
    };
    const savedUser = {
      id: 'user-1',
      facebookUserId: profile.id,
      username: profile.username,
      email: profile.email,
      avatarUrl: profile.picture.data.url,
      bio: null,
      skillLevel: 3,
    } as UserEntity;

    mockJson.mockResolvedValue(profile);
    usersRepository.findOne.mockResolvedValue(null);
    usersRepository.create.mockReturnValue(savedUser);
    usersRepository.save.mockResolvedValue(savedUser);
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.facebookLogin('facebook-access-token');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://graph.facebook.com/me?fields=id,name,email,picture&access_token=facebook-access-token',
    );
    expect(result).toMatchObject({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-1',
        facebookUserId: 'fb-123',
      },
    });
    expect(usersRepository.update).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        refreshTokenHash: expect.any(String),
      }),
    );
  });

  it('rotates refresh tokens', async () => {
    const existingUser = {
      id: 'user-1',
      facebookUserId: 'fb-123',
      username: 'Pickle Player',
      email: 'player@example.com',
      avatarUrl: null,
      bio: null,
      skillLevel: 3,
    } as UserEntity;

    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      facebookUserId: 'fb-123',
      username: 'Pickle Player',
    });
    usersRepository.findOne.mockResolvedValue(existingUser);
    jwtService.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');

    const result = await service.refresh('refresh-token');

    expect(result).toMatchObject({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('refresh-token', {
      secret: 'changeme',
    });
  });

  it('rejects an invalid refresh token', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('bad token'));

    await expect(service.refresh('bad-token')).rejects.toThrow(
      'Invalid refresh token',
    );
  });
});
