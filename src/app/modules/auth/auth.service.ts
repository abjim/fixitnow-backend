import { UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import config from '../../config';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import { jwtHelpers } from '../../utils/jwtHelpers';
import {
  TChangePasswordPayload,
  TLoginPayload,
  TRegisterPayload,
} from './auth.interface';

const registerUser = async (payload: TRegisterPayload) => {
  const email = payload.email.toLowerCase();

  const isUserExist = await prisma.user.findUnique({ where: { email } });

  if (isUserExist) {
    throw new AppError(409, 'User already exist with this email');
  }

  const hashedPassword = await bcrypt.hash(
    payload.password,
    config.bcrypt_salt_rounds,
  );

  // create user, and technician profile if role is technician
  const newUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: payload.name,
        email,
        password: hashedPassword,
        phone: payload.phone,
        address: payload.address,
        role: payload.role,
      },
      omit: { password: true },
    });

    if (payload.role === UserRole.TECHNICIAN) {
      await tx.technicianProfile.create({
        data: {
          userId: user.id,
          city: payload.city as string,
          bio: payload.bio,
          experienceYears: payload.experienceYears ?? 0,
          hourlyRate: payload.hourlyRate ?? 0,
          skills: payload.skills ?? [],
        },
      });
    }

    return user;
  });

  return newUser;
};

const loginUser = async (payload: TLoginPayload) => {
  const user = await prisma.user.findUnique({
    where: { email: payload.email.toLowerCase() },
  });

  if (!user) {
    throw new AppError(401, 'Email or password is incorrect');
  }

  // const isPasswordMatched = payload.password === user.password;
  const isPasswordMatched = await bcrypt.compare(
    payload.password,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new AppError(401, 'Email or password is incorrect');
  }

  if (user.status === UserStatus.BANNED) {
    throw new AppError(403, 'Your account is banned');
  }

  const jwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtHelpers.createToken(
    jwtPayload,
    config.jwt.access_secret,
    config.jwt.access_expires_in,
  );

  const refreshToken = jwtHelpers.createToken(
    jwtPayload,
    config.jwt.refresh_secret,
    config.jwt.refresh_expires_in,
  );

  const { password, ...userWithoutPassword } = user;

  return { accessToken, refreshToken, user: userWithoutPassword };
};

const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    omit: { password: true },
    include: {
      technicianProfile: true,
    },
  });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return user;
};

const changePassword = async (
  userId: string,
  payload: TChangePasswordPayload,
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  // demo accounts are used by everyone on the live server
  const demoAccounts = [
    'admin@fixitnow.com',
    'customer@fixitnow.com',
    'rakib@fixitnow.com',
  ];
  if (demoAccounts.includes(user.email)) {
    throw new AppError(403, 'Password of demo account can not be changed');
  }

  const isPasswordMatched = await bcrypt.compare(
    payload.oldPassword,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new AppError(400, 'Old password is incorrect');
  }

  const hashedPassword = await bcrypt.hash(
    payload.newPassword,
    config.bcrypt_salt_rounds,
  );

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return null;
};

const refreshToken = async (token: string) => {
  if (!token) {
    throw new AppError(401, 'Refresh token not found');
  }

  let decoded;
  try {
    decoded = jwtHelpers.verifyToken(token, config.jwt.refresh_secret);
  } catch {
    throw new AppError(401, 'Invalid refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  if (user.status === UserStatus.BANNED) {
    throw new AppError(403, 'Your account is banned');
  }

  const accessToken = jwtHelpers.createToken(
    { userId: user.id, email: user.email, role: user.role },
    config.jwt.access_secret,
    config.jwt.access_expires_in,
  );

  return { accessToken };
};

export const AuthServices = {
  registerUser,
  loginUser,
  getMe,
  changePassword,
  refreshToken,
};
