import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { UserEntity } from '../database/entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const users = {
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(UserEntity), useValue: users },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('creates a hashed user with an authorized role and returns a safe profile', async () => {
    const dto: CreateUserDto = {
      firstName: 'Taylor',
      lastName: 'Santos',
      email: 'TAYLOR@example.com',
      phoneNumber: '+1 555 0101',
      password: 'Local_test_password_2026',
      userRole: UserRole.AGENT,
    };
    users.findOneBy.mockResolvedValue(null);
    users.create.mockImplementation((user) => user);
    users.save.mockImplementation(async (user) =>
      Object.assign(new UserEntity(), user, {
        userId: 9,
        dateRegistered: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    const result = await service.create(dto);
    const savedUser = users.save.mock.calls[0][0];

    expect(savedUser.email).toBe('taylor@example.com');
    expect(savedUser.userRole).toBe(UserRole.AGENT);
    expect(savedUser.passwordHash).not.toBe(dto.password);
    await expect(
      bcrypt.compare(dto.password, savedUser.passwordHash),
    ).resolves.toBe(true);
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).toMatchObject({
      userId: 9,
      email: 'taylor@example.com',
      userRole: UserRole.AGENT,
    });
  });

  it('rejects deleting a user referenced by listings or inquiries', async () => {
    users.findOneBy.mockResolvedValue(
      Object.assign(new UserEntity(), { userId: 9 }),
    );
    users.remove.mockRejectedValue(
      new QueryFailedError('DELETE FROM `User`', [], {
        code: 'ER_ROW_IS_REFERENCED_2',
      }),
    );

    await expect(service.remove(9)).rejects.toBeInstanceOf(ConflictException);
  });
});
