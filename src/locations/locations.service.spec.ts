import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { LocationEntity } from '../database/entities/location.entity';
import { CreateLocationDto } from './dto/create-location.dto';
import { LocationsService } from './locations.service';

describe('LocationsService', () => {
  const locations = {
    find: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  let service: LocationsService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationsService,
        { provide: getRepositoryToken(LocationEntity), useValue: locations },
      ],
    }).compile();

    service = module.get<LocationsService>(LocationsService);
  });

  it('creates a normalized location with decimal coordinates', async () => {
    const dto: CreateLocationDto = {
      province: ' Cebu ',
      city: ' Cebu City ',
      barangay: ' Lahug ',
      streetAddress: ' 1 Example Street ',
      latitude: 10.3157,
      longitude: 123.8854,
    };
    locations.create.mockImplementation((location) => location);
    locations.save.mockImplementation(async (location) =>
      Object.assign(new LocationEntity(), location, { locationId: 3 }),
    );

    const result = await service.create(dto);

    expect(result).toEqual({
      locationId: 3,
      province: 'Cebu',
      city: 'Cebu City',
      barangay: 'Lahug',
      streetAddress: '1 Example Street',
      latitude: '10.3157',
      longitude: '123.8854',
    });
  });

  it('rejects deleting a location referenced by a property', async () => {
    locations.findOneBy.mockResolvedValue(
      Object.assign(new LocationEntity(), { locationId: 3 }),
    );
    locations.remove.mockRejectedValue(
      new QueryFailedError('DELETE FROM `Location`', [], {
        code: 'ER_ROW_IS_REFERENCED_2',
      }),
    );

    await expect(service.remove(3)).rejects.toBeInstanceOf(ConflictException);
  });
});
