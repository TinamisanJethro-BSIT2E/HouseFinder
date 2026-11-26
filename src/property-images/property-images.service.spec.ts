import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { PropertyImageEntity } from '../database/entities/property-image.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import { PropertyImagesService } from './property-images.service';

describe('PropertyImagesService', () => {
  const images = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    find: jest.fn(),
  };
  const properties = {
    findOne: jest.fn(),
  };
  let service: PropertyImagesService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyImagesService,
        { provide: getRepositoryToken(PropertyImageEntity), useValue: images },
        { provide: getRepositoryToken(PropertyEntity), useValue: properties },
      ],
    }).compile();

    service = module.get<PropertyImagesService>(PropertyImagesService);
  });

  it('allows an Agent to add an image to their own listing', async () => {
    const agent: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };
    const property = Object.assign(new PropertyEntity(), {
      propertyId: 11,
      propertyTitle: 'Coastal home',
      owner: Object.assign(new UserEntity(), { userId: 7 }),
    });
    properties.findOne.mockResolvedValue(property);
    images.create.mockImplementation((image) => image);
    images.save.mockImplementation(async (image) =>
      Object.assign(new PropertyImageEntity(), image, {
        imageId: 5,
        dateUploaded: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    const result = await service.create(agent, 11, {
      imageUrl: 'https://example.com/property.jpg',
    });

    expect(result).toMatchObject({
      imageId: 5,
      imageUrl: 'https://example.com/property.jpg',
      property: { propertyId: 11, propertyTitle: 'Coastal home' },
    });
  });

  it('prevents an Agent from adding an image to another Agent listing', async () => {
    const agent: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };
    properties.findOne.mockResolvedValue(
      Object.assign(new PropertyEntity(), {
        propertyId: 11,
        owner: Object.assign(new UserEntity(), { userId: 8 }),
      }),
    );

    await expect(
      service.create(agent, 11, {
        imageUrl: 'https://example.com/property.jpg',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(images.save).not.toHaveBeenCalled();
  });
});
