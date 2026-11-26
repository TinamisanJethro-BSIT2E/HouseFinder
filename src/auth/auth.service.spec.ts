import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../common/enums/user-role.enum';
import { UserEntity } from '../database/entities/user.entity';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

describe('AuthService', () => {
  const users = {
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
  };
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    jwtService.signAsync.mockResolvedValue('signed-test-token');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(UserEntity), useValue: users },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('hashes the password and always registers a Buyer without returning the hash', async () => {
    const dto: RegisterDto = {
      firstName: ' Jamie ',
      lastName: ' Rivera ',
      email: ' JAMIE@example.com ',
      phoneNumber: '+1 555 0100',
      password: 'Local_test_password_2026',
    };
    users.findOneBy.mockResolvedValue(null);
    users.create.mockImplementation((user) => user);
    users.save.mockImplementation(async (user) =>
      Object.assign(new UserEntity(), user, {
        userId: 7,
        dateRegistered: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    const result = await service.register(dto);
    const savedUser = users.save.mock.calls[0][0];

    expect(savedUser.email).toBe('jamie@example.com');
    expect(savedUser.userRole).toBe(UserRole.BUYER);
    expect(savedUser.passwordHash).not.toBe(dto.password);
    await expect(
      bcrypt.compare(dto.password, savedUser.passwordHash),
    ).resolves.toBe(true);
    expect(result).toMatchObject({
      accessToken: 'signed-test-token',
      tokenType: 'Bearer',
      user: {
        userId: 7,
        email: 'jamie@example.com',
        role: UserRole.BUYER,
      },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects duplicate email registrations', async () => {
    users.findOneBy.mockResolvedValue(new UserEntity());

    await expect(
      service.register({
        firstName: 'Jamie',
        lastName: 'Rivera',
        email: 'jamie@example.com',
        phoneNumber: '+1 555 0100',
        password: 'Local_test_password_2026',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects an incorrect password with a generic login error', async () => {
    const passwordHash = await bcrypt.hash('Correct_test_password_2026', 12);
    const queryBuilder = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(
        Object.assign(new UserEntity(), {
          userId: 7,
          email: 'jamie@example.com',
          passwordHash,
          userRole: UserRole.BUYER,
        }),
      ),
    };
    users.createQueryBuilder.mockReturnValue(queryBuilder);

    const dto: LoginDto = {
      email: 'JAMIE@example.com',
      password: 'Wrong_test_password_2026',
    };

    await expect(service.login(dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });
});
