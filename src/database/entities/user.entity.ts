import {
  CreateDateColumn,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InquiryEntity } from './inquiry.entity';
import { PropertyEntity } from './property.entity';
import { UserRole } from '../../common/enums/user-role.enum';

@Entity({ name: 'User' })
export class UserEntity {
  @PrimaryGeneratedColumn({ name: 'UserID', type: 'int' })
  userId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 100 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 100 })
  lastName: string;

  @Column({
    name: 'Email',
    type: 'varchar',
    length: 254,
    unique: true,
  })
  email: string;

  @Column({
    name: 'PasswordHash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 30 })
  phoneNumber: string;

  @Column({ name: 'UserRole', type: 'varchar', length: 30 })
  userRole: UserRole;

  @CreateDateColumn({ name: 'DateRegistered', type: 'datetime' })
  dateRegistered: Date;

  @OneToMany(() => PropertyEntity, (property) => property.owner)
  properties: PropertyEntity[];

  @OneToMany(() => InquiryEntity, (inquiry) => inquiry.buyer)
  inquiries: InquiryEntity[];
}
