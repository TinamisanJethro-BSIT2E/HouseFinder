import { IsEnum } from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';
import { RegisterDto } from '../../auth/dto/register.dto';

export class CreateUserDto extends RegisterDto {
  @IsEnum(UserRole)
  userRole: UserRole;
}
