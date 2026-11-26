import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { InquiryEntity } from '../database/entities/inquiry.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { UpdateInquiryStatusDto } from './dto/update-inquiry-status.dto';

export interface InquiryRecord {
  inquiryId: number;
  property: {
    propertyId: number;
    propertyTitle: string;
  };
  buyer: {
    userId: number;
    firstName: string;
    lastName: string;
  };
  message: string;
  inquiryDate: Date;
  inquiryStatus: string;
}

const INITIAL_INQUIRY_STATUS = 'New';

function toInquiryRecord(inquiry: InquiryEntity): InquiryRecord {
  return {
    inquiryId: inquiry.inquiryId,
    property: {
      propertyId: inquiry.property.propertyId,
      propertyTitle: inquiry.property.propertyTitle,
    },
    buyer: {
      userId: inquiry.buyer.userId,
      firstName: inquiry.buyer.firstName,
      lastName: inquiry.buyer.lastName,
    },
    message: inquiry.message,
    inquiryDate: inquiry.inquiryDate,
    inquiryStatus: inquiry.inquiryStatus,
  };
}

@Injectable()
export class InquiriesService {
  constructor(
    @InjectRepository(InquiryEntity)
    private readonly inquiries: Repository<InquiryEntity>,
    @InjectRepository(PropertyEntity)
    private readonly properties: Repository<PropertyEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async findAll(actor: AuthenticatedUser): Promise<InquiryRecord[]> {
    const query = this.inquiries
      .createQueryBuilder('inquiry')
      .leftJoinAndSelect('inquiry.property', 'property')
      .leftJoinAndSelect('property.owner', 'owner')
      .leftJoinAndSelect('inquiry.buyer', 'buyer')
      .orderBy('inquiry.inquiryDate', 'DESC');

    if (actor.role === UserRole.BUYER) {
      query.where('buyer.userId = :userId', { userId: actor.userId });
    } else if (actor.role === UserRole.AGENT) {
      query.where('owner.userId = :userId', { userId: actor.userId });
    } else if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('You cannot view inquiries.');
    }

    return (await query.getMany()).map(toInquiryRecord);
  }

  async findById(
    actor: AuthenticatedUser,
    inquiryId: number,
  ): Promise<InquiryRecord> {
    const inquiry = await this.findEntityById(inquiryId);
    this.ensureCanView(actor, inquiry);
    return toInquiryRecord(inquiry);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateInquiryDto,
  ): Promise<InquiryRecord> {
    if (actor.role !== UserRole.BUYER) {
      throw new ForbiddenException('Only Buyers can submit inquiries.');
    }
    if (!dto.message.trim()) {
      throw new BadRequestException('Inquiry message cannot be empty.');
    }

    const property = await this.properties.findOneBy({
      propertyId: dto.propertyId,
    });
    if (!property) {
      throw new NotFoundException(`Property ${dto.propertyId} was not found.`);
    }
    const buyer = await this.users.findOneBy({ userId: actor.userId });
    if (!buyer) {
      throw new UnauthorizedException(
        'The account for this token no longer exists.',
      );
    }

    const inquiry = this.inquiries.create({
      property,
      buyer,
      message: dto.message.trim(),
      inquiryStatus: INITIAL_INQUIRY_STATUS,
    });
    return toInquiryRecord(await this.inquiries.save(inquiry));
  }

  async updateStatus(
    actor: AuthenticatedUser,
    inquiryId: number,
    dto: UpdateInquiryStatusDto,
  ): Promise<InquiryRecord> {
    this.ensureManagementRole(actor);
    const inquiry = await this.findEntityById(inquiryId);
    this.ensureCanManage(actor, inquiry);
    inquiry.inquiryStatus = dto.inquiryStatus;
    return toInquiryRecord(await this.inquiries.save(inquiry));
  }

  async remove(actor: AuthenticatedUser, inquiryId: number): Promise<void> {
    const inquiry = await this.findEntityById(inquiryId);
    this.ensureCanView(actor, inquiry);
    await this.inquiries.remove(inquiry);
  }

  private async findEntityById(inquiryId: number): Promise<InquiryEntity> {
    const inquiry = await this.inquiries.findOne({
      where: { inquiryId },
      relations: { property: { owner: true }, buyer: true },
    });
    if (!inquiry) {
      throw new NotFoundException(`Inquiry ${inquiryId} was not found.`);
    }
    return inquiry;
  }

  private ensureCanView(
    actor: AuthenticatedUser,
    inquiry: InquiryEntity,
  ): void {
    if (
      actor.role === UserRole.ADMIN ||
      (actor.role === UserRole.BUYER &&
        inquiry.buyer.userId === actor.userId) ||
      (actor.role === UserRole.AGENT &&
        inquiry.property.owner.userId === actor.userId)
    ) {
      return;
    }
    throw new ForbiddenException('You cannot access this inquiry.');
  }

  private ensureManagementRole(actor: AuthenticatedUser): void {
    if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.AGENT) {
      throw new ForbiddenException(
        'Only the listing Agent or an Admin can update inquiry status.',
      );
    }
  }

  private ensureCanManage(
    actor: AuthenticatedUser,
    inquiry: InquiryEntity,
  ): void {
    if (
      actor.role !== UserRole.ADMIN &&
      inquiry.property.owner.userId !== actor.userId
    ) {
      throw new ForbiddenException(
        'You can only manage inquiries for your own listings.',
      );
    }
  }
}
