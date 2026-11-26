import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { InquiryEntity } from '../database/entities/inquiry.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import { InquiriesService } from './inquiries.service';

describe('InquiriesService', () => {
  const inquiries = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const properties = {
    findOneBy: jest.fn(),
  };
  const users = {
    findOneBy: jest.fn(),
  };
  let service: InquiriesService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InquiriesService,
        { provide: getRepositoryToken(InquiryEntity), useValue: inquiries },
        { provide: getRepositoryToken(PropertyEntity), useValue: properties },
        { provide: getRepositoryToken(UserEntity), useValue: users },
      ],
    }).compile();

    service = module.get<InquiriesService>(InquiriesService);
  });

  it('creates an inquiry for the authenticated Buyer with the initial status', async () => {
    const buyerActor: AuthenticatedUser = {
      userId: 9,
      email: 'buyer@example.com',
      role: UserRole.BUYER,
    };
    const property = Object.assign(new PropertyEntity(), {
      propertyId: 11,
      propertyTitle: 'Coastal home',
    });
    const buyer = Object.assign(new UserEntity(), {
      userId: 9,
      firstName: 'Alex',
      lastName: 'Buyer',
      email: 'buyer@example.com',
      passwordHash: 'secret-hash',
    });
    properties.findOneBy.mockResolvedValue(property);
    users.findOneBy.mockResolvedValue(buyer);
    inquiries.create.mockImplementation((inquiry) => inquiry);
    inquiries.save.mockImplementation(async (inquiry) =>
      Object.assign(new InquiryEntity(), inquiry, {
        inquiryId: 15,
        inquiryDate: new Date('2026-01-01T00:00:00Z'),
      }),
    );

    const result = await service.create(buyerActor, {
      propertyId: 11,
      message: '  Is this property available?  ',
    });

    expect(result.inquiryStatus).toBe('New');
    expect(result.message).toBe('Is this property available?');
    expect(result.buyer).toEqual({
      userId: 9,
      firstName: 'Alex',
      lastName: 'Buyer',
    });
    expect(result).not.toHaveProperty('buyer.email');
    expect(result).not.toHaveProperty('buyer.passwordHash');
  });

  it('prevents an Agent from submitting a Buyer inquiry', async () => {
    const agent: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };

    await expect(
      service.create(agent, {
        propertyId: 11,
        message: 'Please contact me.',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(properties.findOneBy).not.toHaveBeenCalled();
  });

  it('prevents an Agent from updating an inquiry for another Agent listing', async () => {
    const agent: AuthenticatedUser = {
      userId: 7,
      email: 'agent@example.com',
      role: UserRole.AGENT,
    };
    inquiries.findOne.mockResolvedValue(
      Object.assign(new InquiryEntity(), {
        inquiryId: 15,
        property: Object.assign(new PropertyEntity(), {
          owner: Object.assign(new UserEntity(), { userId: 8 }),
        }),
        buyer: new UserEntity(),
      }),
    );

    await expect(
      service.updateStatus(agent, 15, { inquiryStatus: 'Contacted' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(inquiries.save).not.toHaveBeenCalled();
  });
});
