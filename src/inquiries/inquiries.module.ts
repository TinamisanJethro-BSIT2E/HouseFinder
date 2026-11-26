import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InquiryEntity } from '../database/entities/inquiry.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { UserEntity } from '../database/entities/user.entity';
import { InquiriesController } from './inquiries.controller';
import { InquiriesService } from './inquiries.service';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([InquiryEntity, PropertyEntity, UserEntity]),
  ],
  controllers: [InquiriesController],
  providers: [InquiriesService],
})
export class InquiriesModule {}
