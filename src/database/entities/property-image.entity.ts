import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PropertyEntity } from './property.entity';

@Entity({ name: 'Property_Image' })
export class PropertyImageEntity {
  @PrimaryGeneratedColumn({ name: 'ImageID', type: 'int' })
  imageId: number;

  @ManyToOne(() => PropertyEntity, (property) => property.images, {
    nullable: false,
  })
  @JoinColumn({ name: 'PropertyID', referencedColumnName: 'propertyId' })
  property: PropertyEntity;

  @Column({ name: 'ImageURL', type: 'varchar', length: 2048 })
  imageUrl: string;

  @CreateDateColumn({ name: 'DateUploaded', type: 'datetime' })
  dateUploaded: Date;
}
