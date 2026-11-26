import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { PropertyImageEntity } from '../database/entities/property-image.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { UpdatePropertyImageDto } from './dto/update-property-image.dto';

export interface PropertyImageRecord {
  imageId: number;
  imageUrl: string;
  dateUploaded: Date;
  property: {
    propertyId: number;
    propertyTitle: string;
  };
}

function toPropertyImageRecord(
  image: PropertyImageEntity,
): PropertyImageRecord {
  return {
    imageId: image.imageId,
    imageUrl: image.imageUrl,
    dateUploaded: image.dateUploaded,
    property: {
      propertyId: image.property.propertyId,
      propertyTitle: image.property.propertyTitle,
    },
  };
}

@Injectable()
export class PropertyImagesService {
  constructor(
    @InjectRepository(PropertyImageEntity)
    private readonly images: Repository<PropertyImageEntity>,
    @InjectRepository(PropertyEntity)
    private readonly properties: Repository<PropertyEntity>,
  ) {}

  async findAllForProperty(propertyId: number): Promise<PropertyImageRecord[]> {
    await this.findPropertyById(propertyId);
    const images = await this.images.find({
      where: { property: { propertyId } },
      relations: { property: true },
      order: { imageId: 'ASC' },
    });
    return images.map(toPropertyImageRecord);
  }

  async findById(imageId: number): Promise<PropertyImageRecord> {
    return toPropertyImageRecord(await this.findEntityById(imageId));
  }

  async create(
    actor: AuthenticatedUser,
    propertyId: number,
    dto: CreatePropertyImageDto,
  ): Promise<PropertyImageRecord> {
    this.ensureManagementRole(actor);
    const property = await this.findPropertyById(propertyId);
    this.ensureCanManage(actor, property);
    const image = this.images.create({
      property,
      imageUrl: dto.imageUrl,
    });
    return toPropertyImageRecord(await this.images.save(image));
  }

  async update(
    actor: AuthenticatedUser,
    imageId: number,
    dto: UpdatePropertyImageDto,
  ): Promise<PropertyImageRecord> {
    this.ensureManagementRole(actor);
    const image = await this.findEntityById(imageId);
    this.ensureCanManage(actor, image.property);
    image.imageUrl = dto.imageUrl;
    return toPropertyImageRecord(await this.images.save(image));
  }

  async remove(actor: AuthenticatedUser, imageId: number): Promise<void> {
    this.ensureManagementRole(actor);
    const image = await this.findEntityById(imageId);
    this.ensureCanManage(actor, image.property);
    await this.images.remove(image);
  }

  private async findPropertyById(propertyId: number): Promise<PropertyEntity> {
    const property = await this.properties.findOne({
      where: { propertyId },
      relations: { owner: true },
    });
    if (!property) {
      throw new NotFoundException(`Property ${propertyId} was not found.`);
    }
    return property;
  }

  private async findEntityById(imageId: number): Promise<PropertyImageEntity> {
    const image = await this.images.findOne({
      where: { imageId },
      relations: { property: { owner: true } },
    });
    if (!image) {
      throw new NotFoundException(`Property image ${imageId} was not found.`);
    }
    return image;
  }

  private ensureManagementRole(actor: AuthenticatedUser): void {
    if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.AGENT) {
      throw new ForbiddenException(
        'Only Agents and Admins can manage property images.',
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
        'You can only manage images for properties that you own.',
      );
    }
  }
}
