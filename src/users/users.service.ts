import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { UserEntity } from '../database/entities/user.entity';
import {
  hashPassword,
  isWithinBcryptPasswordLimit,
} from '../auth/password-hasher';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateOwnProfileDto } from './dto/update-own-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface UserProfile {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  userRole: UserEntity['userRole'];
  dateRegistered: Date;
}

function toUserProfile(user: UserEntity): UserProfile {
  return {
    userId: user.userId,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    userRole: user.userRole,
    dateRegistered: user.dateRegistered,
  };
}

function hasErrorCode(error: unknown): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  );
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async findAll(): Promise<UserProfile[]> {
    const users = await this.users.find({ order: { userId: 'ASC' } });
    return users.map(toUserProfile);
  }

  async findById(userId: number): Promise<UserProfile> {
    const user = await this.findEntityById(userId);
    return toUserProfile(user);
  }

  async create(dto: CreateUserDto): Promise<UserProfile> {
    if (!isWithinBcryptPasswordLimit(dto.password)) {
      throw new BadRequestException(
        'Password must be no more than 72 UTF-8 bytes.',
      );
    }

    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.users.findOneBy({ email });
    if (existingUser) {
      throw new ConflictException('An account with this email already exists.');
    }

    const user = this.users.create({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email,
      phoneNumber: dto.phoneNumber.trim(),
      passwordHash: await hashPassword(dto.password),
      userRole: dto.userRole,
    });

    return toUserProfile(await this.saveUser(user));
  }

  async updateOwnProfile(
    userId: number,
    dto: UpdateOwnProfileDto,
  ): Promise<UserProfile> {
    this.ensureUpdateHasFields(dto);
    const user = await this.findEntityById(userId);
    if (dto.firstName !== undefined) user.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) user.lastName = dto.lastName.trim();
    if (dto.phoneNumber !== undefined)
      user.phoneNumber = dto.phoneNumber.trim();
    return toUserProfile(await this.saveUser(user));
  }

  async update(userId: number, dto: UpdateUserDto): Promise<UserProfile> {
    this.ensureUpdateHasFields(dto);
    const user = await this.findEntityById(userId);

    if (dto.firstName !== undefined) user.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) user.lastName = dto.lastName.trim();
    if (dto.phoneNumber !== undefined)
      user.phoneNumber = dto.phoneNumber.trim();
    if (dto.userRole !== undefined) user.userRole = dto.userRole;
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const existingUser = await this.users.findOneBy({ email });
      if (existingUser && existingUser.userId !== userId) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      user.email = email;
    }

    return toUserProfile(await this.saveUser(user));
  }

  async remove(userId: number): Promise<void> {
    const user = await this.findEntityById(userId);
    try {
      await this.users.remove(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        hasErrorCode(error.driverError) &&
        ['ER_ROW_IS_REFERENCED', 'ER_ROW_IS_REFERENCED_2'].includes(
          error.driverError.code,
        )
      ) {
        throw new ConflictException(
          'This user cannot be deleted while properties or inquiries reference them.',
        );
      }
      throw error;
    }
  }

  private async findEntityById(userId: number): Promise<UserEntity> {
    const user = await this.users.findOneBy({ userId });
    if (!user) {
      throw new NotFoundException(`User ${userId} was not found.`);
    }
    return user;
  }

  private async saveUser(user: UserEntity): Promise<UserEntity> {
    try {
      return await this.users.save(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        hasErrorCode(error.driverError) &&
        error.driverError.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  private ensureUpdateHasFields(
    dto: UpdateOwnProfileDto | UpdateUserDto,
  ): void {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('At least one field must be provided.');
    }
  }
}
