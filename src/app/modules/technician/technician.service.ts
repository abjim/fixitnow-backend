import { Prisma } from '@prisma/client';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';

type TSlot = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

const getAllTechnicians = async (
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const search = filters.search as string | undefined;
  const city = filters.city as string | undefined;
  const categoryId = filters.categoryId as string | undefined;
  const minRating = filters.minRating as string | undefined;
  const maxRate = filters.maxRate as string | undefined;
  const isAvailable = filters.isAvailable as string | undefined;

  // dont show banned technicians
  const where: Prisma.TechnicianProfileWhereInput = {
    user: { status: 'ACTIVE' },
  };

  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { city: { contains: search, mode: 'insensitive' } },
      { serviceArea: { contains: search, mode: 'insensitive' } },
      { skills: { has: search } },
    ];
  }

  if (city) {
    where.city = { equals: city, mode: 'insensitive' };
  }

  if (categoryId) {
    where.services = { some: { categoryId, isActive: true } };
  }

  if (minRating) {
    where.avgRating = { gte: Number(minRating) };
  }

  if (maxRate) {
    where.hourlyRate = { lte: Number(maxRate) };
  }

  if (isAvailable) {
    where.isAvailable = isAvailable === 'true';
  }

  const [data, total] = await Promise.all([
    prisma.technicianProfile.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { services: true, reviews: true } },
      },
    }),
    prisma.technicianProfile.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getSingleTechnician = async (id: string) => {
  const technician = await prisma.technicianProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          status: true,
        },
      },
      services: {
        where: { isActive: true },
        include: { category: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
      },
      availabilities: {
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
      reviews: {
        include: { customer: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });

  if (!technician) {
    throw new AppError(404, 'Technician not found');
  }

  return technician;
};

const getMyProfile = async (userId: string) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true, address: true },
      },
      services: { include: { category: { select: { id: true, name: true } } } },
      availabilities: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
      _count: { select: { bookings: true, reviews: true } },
    },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  return profile;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const updateMyProfile = async (userId: string, payload: any) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  const result = await prisma.technicianProfile.update({
    where: { userId },
    data: payload,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  return result;
};

const getMyAvailability = async (userId: string) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  const result = await prisma.availability.findMany({
    where: { technicianId: profile.id },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });

  return result;
};

const updateMyAvailability = async (userId: string, slots: TSlot[]) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  // check duplicate slot (same day + same start time)
  const keys = slots.map((slot) => `${slot.dayOfWeek}-${slot.startTime}`);
  if (new Set(keys).size !== keys.length) {
    throw new AppError(400, 'Duplicate slot found');
  }

  // delete old slots and add the new ones
  const result = await prisma.$transaction(async (tx) => {
    await tx.availability.deleteMany({ where: { technicianId: profile.id } });

    await tx.availability.createMany({
      data: slots.map((slot) => ({ ...slot, technicianId: profile.id })),
    });

    return tx.availability.findMany({
      where: { technicianId: profile.id },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  });

  return result;
};

export const TechnicianServices = {
  getAllTechnicians,
  getSingleTechnician,
  getMyProfile,
  updateMyProfile,
  getMyAvailability,
  updateMyAvailability,
};
