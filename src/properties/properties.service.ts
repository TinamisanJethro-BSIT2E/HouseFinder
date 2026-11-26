import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { LocationEntity } from '../database/entities/location.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

export interface PropertyRecord {
  propertyId: number;
  propertyTitle: string;
  description: string;
  propertyType: string;
  price: string;
  bedrooms: number;
  bathrooms: number;
  lotArea: string;
  propertyStatus: string;
  datePosted: Date;
  owner: {
    userId: number;
    firstName: string;
    lastName: string;
    userRole: UserRole;
  };
  location: {
    locationId: number;
    province: string;
    city: string;
    barangay: string;
    streetAddress: string;
    latitude: string;
    longitude: string;
  };
}

function toPropertyRecord(property: PropertyEntity): PropertyRecord {
  return {
    propertyId: property.propertyId,
    propertyTitle: property.propertyTitle,
    description: property.description,
    propertyType: property.propertyType,
    price: property.price,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    lotArea: property.lotArea,
    propertyStatus: property.propertyStatus,
    datePosted: property.datePosted,
    owner: {
      userId: property.owner.userId,
      firstName: property.owner.firstName,
      lastName: property.owner.lastName,
      userRole: property.owner.userRole,
    },
    location: {
      locationId: property.location.locationId,
      province: property.location.province,
      city: property.location.city,
      barangay: property.location.barangay,
      streetAddress: property.location.streetAddress,
      latitude: property.location.latitude,
      longitude: property.location.longitude,
    },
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
export class PropertiesService {
  constructor(
    @InjectRepository(PropertyEntity)
    private readonly properties: Repository<PropertyEntity>,
    @InjectRepository(LocationEntity)
    private readonly locations: Repository<LocationEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async findAll(): Promise<PropertyRecord[]> {
    const properties = await this.properties.find({
      relations: { owner: true, location: true },
      order: { propertyId: 'DESC' },
    });
    return properties.map(toPropertyRecord);
  }

  async findById(propertyId: number): Promise<PropertyRecord> {
    return toPropertyRecord(await this.findEntityById(propertyId));
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreatePropertyDto,
  ): Promise<PropertyRecord> {
    this.ensureListingRole(actor);
    const owner = await this.users.findOneBy({ userId: actor.userId });
    if (!owner) {
      throw new UnauthorizedException(
        'The account for this token no longer exists.',
      );
    }
    const location = await this.locations.findOneBy({
      locationId: dto.locationId,
    });
    if (!location) {
      throw new NotFoundException(`Location ${dto.locationId} was not found.`);
    }

    const property = this.properties.create({
      propertyTitle: dto.propertyTitle.trim(),
      description: dto.description,
      propertyType: dto.propertyType.trim(),
      price: dto.price.toFixed(2),
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      lotArea: dto.lotArea.toFixed(2),
      propertyStatus: dto.propertyStatus.trim(),
      owner,
      location,
    });

    return toPropertyRecord(await this.properties.save(property));
  }

  async update(
    actor: AuthenticatedUser,
    propertyId: number,
    dto: UpdatePropertyDto,
  ): Promise<PropertyRecord> {
    this.ensureListingRole(actor);
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('At least one field must be provided.');
    }

    const property = await this.findEntityById(propertyId);
    this.ensureCanManage(actor, property);

    if (dto.propertyTitle !== undefined) {
      property.propertyTitle = dto.propertyTitle.trim();
    }
    if (dto.description !== undefined) property.description = dto.description;
    if (dto.propertyType !== undefined) {
      property.propertyType = dto.propertyType.trim();
    }
    if (dto.price !== undefined) property.price = dto.price.toFixed(2);
    if (dto.bedrooms !== undefined) property.bedrooms = dto.bedrooms;
    if (dto.bathrooms !== undefined) property.bathrooms = dto.bathrooms;
    if (dto.lotArea !== undefined) property.lotArea = dto.lotArea.toFixed(2);
    if (dto.propertyStatus !== undefined) {
      property.propertyStatus = dto.propertyStatus.trim();
    }
    if (dto.locationId !== undefined) {
      const location = await this.locations.findOneBy({
        locationId: dto.locationId,
      });
      if (!location) {
        throw new NotFoundException(
          `Location ${dto.locationId} was not found.`,
        );
      }
      property.location = location;
    }

    return toPropertyRecord(await this.properties.save(property));
  }

  async remove(actor: AuthenticatedUser, propertyId: number): Promise<void> {
    this.ensureListingRole(actor);
    const property = await this.findEntityById(propertyId);
    this.ensureCanManage(actor, property);
    try {
      await this.properties.remove(property);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        hasErrorCode(error.driverError) &&
        ['ER_ROW_IS_REFERENCED', 'ER_ROW_IS_REFERENCED_2'].includes(
          error.driverError.code,
        )
      ) {
        throw new ConflictException(
          'This property cannot be deleted while inquiries or images reference it.',
        );
      }
      throw error;
    }
  }

  private async findEntityById(propertyId: number): Promise<PropertyEntity> {
    const property = await this.properties.findOne({
      where: { propertyId },
      relations: { owner: true, location: true },
    });
    if (!property) {
      throw new NotFoundException(`Property ${propertyId} was not found.`);
    }
    return property;
  }

  private ensureListingRole(actor: AuthenticatedUser): void {
    if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.AGENT) {
      throw new ForbiddenException(
        'Only Agents and Admins can manage listings.',
      );
    }
  }

  private ensureCanManage(
    actor: AuthenticatedUser,
    property: PropertyEntity,
  ): void {
    if (
      actor.role !== UserRole.ADMIN &&
      property.owner.userId !== actor.userId
    ) {
      throw new ForbiddenException(
        'You can only manage properties that you own.',
      );
    }
  }
}
