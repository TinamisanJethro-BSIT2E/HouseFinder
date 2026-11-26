import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { PropertyImageEntity } from '../database/entities/property-image.entity';
import { PropertyEntity } from '../database/entities/property.entity';
import { PropertyImagesController } from './property-images.controller';
import { PropertyImagesService } from './property-images.service';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([PropertyImageEntity, PropertyEntity]),
  ],
  controllers: [PropertyImagesController],
  providers: [PropertyImagesService],
})
export class PropertyImagesModule {}
