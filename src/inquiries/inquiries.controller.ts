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
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { UpdateInquiryStatusDto } from './dto/update-inquiry-status.dto';
import { InquiriesService } from './inquiries.service';

interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

@Controller('api/v1/inquiries')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.inquiriesService.findAll(this.getCurrentUser(request));
  }

  @Get(':id')
  findById(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) inquiryId: number,
  ) {
    return this.inquiriesService.findById(
      this.getCurrentUser(request),
      inquiryId,
    );
  }

  @Post()
  @Roles(UserRole.BUYER)
  @HttpCode(HttpStatus.CREATED)
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateInquiryDto) {
    return this.inquiriesService.create(this.getCurrentUser(request), dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.AGENT)
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) inquiryId: number,
    @Body() dto: UpdateInquiryStatusDto,
  ) {
    return this.inquiriesService.updateStatus(
      this.getCurrentUser(request),
      inquiryId,
      dto,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) inquiryId: number,
  ) {
    return this.inquiriesService.remove(
      this.getCurrentUser(request),
      inquiryId,
    );
  }

  private getCurrentUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.user) {
      throw new UnauthorizedException();
    }
    return request.user;
  }
}
