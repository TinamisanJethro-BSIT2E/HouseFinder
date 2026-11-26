import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PropertyEntity } from './property.entity';
import { UserEntity } from './user.entity';

@Entity({ name: 'Inquiry' })
export class InquiryEntity {
  @PrimaryGeneratedColumn({ name: 'InquiryID', type: 'int' })
  inquiryId: number;

  @ManyToOne(() => PropertyEntity, (property) => property.inquiries, {
    nullable: false,
  })
  @JoinColumn({ name: 'PropertyID', referencedColumnName: 'propertyId' })
  property: PropertyEntity;

  @ManyToOne(() => UserEntity, (user) => user.inquiries, {
    nullable: false,
  })
  @JoinColumn({ name: 'BuyerID', referencedColumnName: 'userId' })
  buyer: UserEntity;

  @Column({ name: 'Message', type: 'text' })
  message: string;

  @CreateDateColumn({ name: 'InquiryDate', type: 'datetime' })
  inquiryDate: Date;

  @Column({ name: 'InquiryStatus', type: 'varchar', length: 50 })
  inquiryStatus: string;
}
