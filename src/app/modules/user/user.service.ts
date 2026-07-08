import { Prisma, UserRole, UserStatus } from '@prisma/client';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';

const updateMyProfile = async (
  userId: string,
  payload: { name?: string; phone?: string; address?: string },
) => {
  const result = await prisma.user.update({
    where: { id: userId },
    data: payload,
    omit: { password: true },
  });

  return result;
};

const getAllUsers = async (
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const search = filters.search as string | undefined;
  const role = filters.role as UserRole | undefined;
  const status = filters.status as UserStatus | undefined;

  const where: Prisma.UserWhereInput = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (role) {
    where.role = role;
  }

  if (status) {
    where.status = status;
  }

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      omit: { password: true },
      include: { technicianProfile: true },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const updateUserStatus = async (
  adminId: string,
  targetUserId: string,
  status: UserStatus,
) => {
  if (adminId === targetUserId) {
    throw new AppError(400, 'You can not change your own status');
  }

  const user = await prisma.user.findUnique({ where: { id: targetUserId } });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  if (user.role === UserRole.ADMIN) {
    throw new AppError(403, 'Admin can not be banned');
  }

  // demo accounts are used by everyone on the live server
  if (['customer@fixitnow.com', 'rakib@fixitnow.com'].includes(user.email)) {
    throw new AppError(403, 'Demo account can not be banned');
  }

  const result = await prisma.user.update({
    where: { id: targetUserId },
    data: { status },
    omit: { password: true },
  });

  return result;
};

export const UserServices = {
  updateMyProfile,
  getAllUsers,
  updateUserStatus,
};
