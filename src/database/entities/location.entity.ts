import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { PropertyEntity } from './property.entity';

@Entity({ name: 'Location' })
export class LocationEntity {
  @PrimaryGeneratedColumn({ name: 'LocationID', type: 'int' })
  locationId: number;

  @Column({ name: 'Province', type: 'varchar', length: 100 })
  province: string;

  @Column({ name: 'City', type: 'varchar', length: 100 })
  city: string;

  @Column({ name: 'Barangay', type: 'varchar', length: 100 })
  barangay: string;

  @Column({ name: 'StreetAddress', type: 'varchar', length: 255 })
  streetAddress: string;

  @Column({
    name: 'Latitude',
    type: 'decimal',
    precision: 10,
    scale: 7,
  })
  latitude: string;

  @Column({
    name: 'Longitude',
    type: 'decimal',
    precision: 10,
    scale: 7,
  })
  longitude: string;

  @OneToMany(() => PropertyEntity, (property) => property.location)
  properties: PropertyEntity[];
}
