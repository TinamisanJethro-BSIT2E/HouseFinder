import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { LocationEntity } from '../database/entities/location.entity';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

export interface LocationRecord {
  locationId: number;
  province: string;
  city: string;
  barangay: string;
  streetAddress: string;
  latitude: string;
  longitude: string;
}

function toLocationRecord(location: LocationEntity): LocationRecord {
  return {
    locationId: location.locationId,
    province: location.province,
    city: location.city,
    barangay: location.barangay,
    streetAddress: location.streetAddress,
    latitude: location.latitude,
    longitude: location.longitude,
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
export class LocationsService {
  constructor(
    @InjectRepository(LocationEntity)
    private readonly locations: Repository<LocationEntity>,
  ) {}

  async findAll(): Promise<LocationRecord[]> {
    const locations = await this.locations.find({
      order: { locationId: 'ASC' },
    });
    return locations.map(toLocationRecord);
  }

  async findById(locationId: number): Promise<LocationRecord> {
    return toLocationRecord(await this.findEntityById(locationId));
  }

  async create(dto: CreateLocationDto): Promise<LocationRecord> {
    const location = this.locations.create({
      province: dto.province.trim(),
      city: dto.city.trim(),
      barangay: dto.barangay.trim(),
      streetAddress: dto.streetAddress.trim(),
      latitude: String(dto.latitude),
      longitude: String(dto.longitude),
    });
    return toLocationRecord(await this.locations.save(location));
  }

  async update(
    locationId: number,
    dto: UpdateLocationDto,
  ): Promise<LocationRecord> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('At least one field must be provided.');
    }

    const location = await this.findEntityById(locationId);
    if (dto.province !== undefined) location.province = dto.province.trim();
    if (dto.city !== undefined) location.city = dto.city.trim();
    if (dto.barangay !== undefined) location.barangay = dto.barangay.trim();
    if (dto.streetAddress !== undefined) {
      location.streetAddress = dto.streetAddress.trim();
    }
    if (dto.latitude !== undefined) location.latitude = String(dto.latitude);
    if (dto.longitude !== undefined) location.longitude = String(dto.longitude);

    return toLocationRecord(await this.locations.save(location));
  }

  async remove(locationId: number): Promise<void> {
    const location = await this.findEntityById(locationId);
    try {
      await this.locations.remove(location);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        hasErrorCode(error.driverError) &&
        ['ER_ROW_IS_REFERENCED', 'ER_ROW_IS_REFERENCED_2'].includes(
          error.driverError.code,
        )
      ) {
        throw new ConflictException(
          'This location cannot be deleted while properties reference it.',
        );
      }
      throw error;
    }
  }

  private async findEntityById(locationId: number): Promise<LocationEntity> {
    const location = await this.locations.findOneBy({ locationId });
    if (!location) {
      throw new NotFoundException(`Location ${locationId} was not found.`);
    }
    return location;
  }
}
