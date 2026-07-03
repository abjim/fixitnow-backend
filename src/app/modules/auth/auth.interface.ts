import { UserRole } from '@prisma/client';

export type TRegisterPayload = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
  role: UserRole;
  // technician fields
  city?: string;
  bio?: string;
  experienceYears?: number;
  hourlyRate?: number;
  skills?: string[];
};

export type TLoginPayload = {
  email: string;
  password: string;
};

export type TChangePasswordPayload = {
  oldPassword: string;
  newPassword: string;
};
