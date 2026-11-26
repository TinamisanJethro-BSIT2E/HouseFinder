import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { UpdatePropertyImageDto } from './dto/update-property-image.dto';
import { PropertyImagesService } from './property-images.service';

interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

@Controller('api/v1')
export class PropertyImagesController {
  constructor(private readonly propertyImagesService: PropertyImagesService) {}

  @Get('properties/:propertyId/images')
  findAllForProperty(@Param('propertyId', ParseIntPipe) propertyId: number) {
    return this.propertyImagesService.findAllForProperty(propertyId);
  }

  @Get('property-images/:id')
  findById(@Param('id', ParseIntPipe) imageId: number) {
    return this.propertyImagesService.findById(imageId);
  }

  @Post('properties/:propertyId/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.CREATED)
  create(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreatePropertyImageDto,
  ) {
    return this.propertyImagesService.create(
      this.getCurrentUser(request),
      propertyId,
      dto,
    );
  }

  @Patch('property-images/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.AGENT)
  update(
    @Param('id', ParseIntPipe) imageId: number,
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdatePropertyImageDto,
  ) {
    return this.propertyImagesService.update(
      this.getCurrentUser(request),
      imageId,
      dto,
    );
  }

  @Delete('property-images/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIntPipe) imageId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertyImagesService.remove(
      this.getCurrentUser(request),
      imageId,
    );
  }

  private getCurrentUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.user) {
      throw new UnauthorizedException();
    }
    return request.user;
  }
}
