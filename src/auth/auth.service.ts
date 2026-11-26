import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { QueryFailedError, Repository } from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { UserEntity } from '../database/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { JWT_EXPIRES_IN_SECONDS } from './jwt-config';
import {
  hashPassword,
  isWithinBcryptPasswordLimit,
  verifyPassword,
} from './password-hasher';

function hasErrorCode(error: unknown): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  );
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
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
      userRole: UserRole.BUYER,
    });

    let savedUser: UserEntity;
    try {
      savedUser = await this.users.save(user);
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

    return this.createAuthResponse(savedUser);
  }

  async login(dto: LoginDto) {
    if (!isWithinBcryptPasswordLimit(dto.password)) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const email = dto.email.trim().toLowerCase();
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();

    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.createAuthResponse(user);
  }

  private async createAuthResponse(user: UserEntity) {
    const payload: JwtPayload = {
      sub: user.userId,
      email: user.email,
      role: user.userRole,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    const authenticatedUser: AuthenticatedUser = {
      userId: user.userId,
      email: user.email,
      role: user.userRole,
    };

    return {
      accessToken,
      tokenType: 'Bearer' as const,
      expiresIn: JWT_EXPIRES_IN_SECONDS,
      user: authenticatedUser,
    };
  }
}
