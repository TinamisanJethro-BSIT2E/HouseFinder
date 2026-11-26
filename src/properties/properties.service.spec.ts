import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LocationEntity } from '../database/entities/location.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertiesService } from './properties.service';

describe('PropertiesService', () => {
  const properties = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const locations = {
    findOneBy: jest.fn(),
  };
  const users = {
    findOneBy: jest.fn(),
  };
  let service: PropertiesService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        { provide: getRepositoryToken(PropertyEntity), useValue: properties },
        { provide: getRepositoryToken(LocationEntity), useValue: locations },
        { provide: getRepositoryToken(UserEntity), useValue: users },
      ],
    }).compile();

    service = module.get<PropertiesService>(PropertiesService);
  });

  it('creates a property owned by the authenticated Agent', async () => {
    const actor: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };
    const dto: CreatePropertyDto = {
      propertyTitle: 'Coastal home',
      description: 'A sample property listing.',
      propertyType: 'House and Lot',
      price: 850000,
      locationId: 3,
      bedrooms: 3,
      bathrooms: 2,
      lotArea: 120.5,
      propertyStatus: 'For Sale',
    };
    const owner = Object.assign(new UserEntity(), {
      userId: 7,
      firstName: 'Taylor',
      lastName: 'Santos',
      userRole: UserRole.AGENT,
    });
    const location = Object.assign(new LocationEntity(), {
      locationId: 3,
      province: 'Cebu',
      city: 'Cebu City',
      barangay: 'Lahug',
      streetAddress: '1 Example Street',
      latitude: '10.3157',
      longitude: '123.8854',
    });
    users.findOneBy.mockResolvedValue(owner);
    locations.findOneBy.mockResolvedValue(location);
    properties.create.mockImplementation((property) => property);
    properties.save.mockImplementation(async (property) =>
      Object.assign(new PropertyEntity(), property, {
        propertyId: 11,
        datePosted: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    const result = await service.create(actor, dto);

    expect(result.propertyId).toBe(11);
    expect(result.price).toBe('850000.00');
    expect(result.lotArea).toBe('120.50');
    expect(result.owner).toMatchObject({ userId: 7, userRole: UserRole.AGENT });
    expect(result).not.toHaveProperty('owner.passwordHash');
  });

  it('prevents an Agent from updating another owners property', async () => {
    const actor: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };
    properties.findOne.mockResolvedValue(
      Object.assign(new PropertyEntity(), {
        propertyId: 11,
        owner: Object.assign(new UserEntity(), { userId: 8 }),
        location: new LocationEntity(),
      }),
    );

    await expect(
      service.update(actor, 11, { propertyTitle: 'Changed listing' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(properties.save).not.toHaveBeenCalled();
  });

  it('prevents Buyers from creating property listings', async () => {
    const buyer: AuthenticatedUser = {
      userId: 9,
      email: 'buyer@example.com',
      role: UserRole.BUYER,
    };

    await expect(
      service.create(buyer, {
        propertyTitle: 'Coastal home',
        description: 'A sample property listing.',
        propertyType: 'House and Lot',
        price: 850000,
        locationId: 3,
        bedrooms: 3,
        bathrooms: 2,
        lotArea: 120.5,
        propertyStatus: 'For Sale',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(users.findOneBy).not.toHaveBeenCalled();
  });
});
