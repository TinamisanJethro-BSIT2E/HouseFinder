import { UserRole } from '../../common/enums/user-role.enum';

export interface AuthenticatedUser {
  userId: number;
  email: string;
  role: UserRole;
}
