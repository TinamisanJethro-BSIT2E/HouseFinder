import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  JoinColumn,
} from 'typeorm';
import { InquiryEntity } from './inquiry.entity';
import { LocationEntity } from './location.entity';
import { PropertyImageEntity } from './property-image.entity';
import { UserEntity } from './user.entity';

@Entity({ name: 'Property' })
export class PropertyEntity {
  @PrimaryGeneratedColumn({ name: 'PropertyID', type: 'int' })
  propertyId: number;

  @ManyToOne(() => UserEntity, (user) => user.properties, {
    nullable: false,
  })
  @JoinColumn({ name: 'UserID', referencedColumnName: 'userId' })
  owner: UserEntity;

  @Column({ name: 'PropertyTitle', type: 'varchar', length: 255 })
  propertyTitle: string;

  @Column({ name: 'Description', type: 'text' })
  description: string;

  @Column({ name: 'PropertyType', type: 'varchar', length: 100 })
  propertyType: string;

  @Column({
    name: 'Price',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  price: string;

  @ManyToOne(() => LocationEntity, (location) => location.properties, {
    nullable: false,
  })
  @JoinColumn({ name: 'LocationID', referencedColumnName: 'locationId' })
  location: LocationEntity;

  @Column({ name: 'Bedrooms', type: 'int' })
  bedrooms: number;

  @Column({ name: 'Bathrooms', type: 'int' })
  bathrooms: number;

  @Column({
    name: 'LotArea',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  lotArea: string;

  @Column({ name: 'PropertyStatus', type: 'varchar', length: 50 })
  propertyStatus: string;

  @CreateDateColumn({ name: 'DatePosted', type: 'datetime' })
  datePosted: Date;

  @OneToMany(() => InquiryEntity, (inquiry) => inquiry.property)
  inquiries: InquiryEntity[];

  @OneToMany(() => PropertyImageEntity, (image) => image.property)
  images: PropertyImageEntity[];
}
