import { UserRole } from '@prisma/client';

export type TAuthUser = {
  userId: string;
  email: string;
  role: UserRole;
};
