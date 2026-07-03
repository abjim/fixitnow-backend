import { Prisma } from '@prisma/client';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';

const technicianSelect = {
  id: true,
  city: true,
  serviceArea: true,
  hourlyRate: true,
  avgRating: true,
  totalReviews: true,
  isAvailable: true,
  user: { select: { id: true, name: true, phone: true } },
};

const getTechnicianProfile = async (userId: string) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  return profile;
};

const createService = async (
  userId: string,
  payload: {
    title: string;
    description: string;
    price: number;
    durationMinutes?: number;
    categoryId: string;
  },
) => {
  const profile = await getTechnicianProfile(userId);

  const category = await prisma.category.findUnique({
    where: { id: payload.categoryId },
  });

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  if (!category.isActive) {
    throw new AppError(400, 'Category is not active');
  }

  const result = await prisma.service.create({
    data: { ...payload, technicianId: profile.id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  return result;
};

const getAllServices = async (
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const search = filters.search as string | undefined;
  const categoryId = filters.categoryId as string | undefined;
  const category = filters.category as string | undefined;
  const city = filters.city as string | undefined;
  const minPrice = filters.minPrice as string | undefined;
  const maxPrice = filters.maxPrice as string | undefined;
  const minRating = filters.minRating as string | undefined;

  const where: Prisma.ServiceWhereInput = {
    isActive: true,
    technician: { user: { status: 'ACTIVE' } },
  };

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (categoryId) {
    where.categoryId = categoryId;
  }

  // filter by category slug, ex: ?category=plumbing
  if (category) {
    where.category = { slug: category };
  }

  if (city || minRating) {
    where.technician = {
      user: { status: 'ACTIVE' },
      ...(city ? { city: { equals: city, mode: 'insensitive' } } : {}),
      ...(minRating ? { avgRating: { gte: Number(minRating) } } : {}),
    };
  }

  if (minPrice || maxPrice) {
    where.price = {
      ...(minPrice ? { gte: Number(minPrice) } : {}),
      ...(maxPrice ? { lte: Number(maxPrice) } : {}),
    };
  }

  // rating is in technician table
  const orderBy: Prisma.ServiceOrderByWithRelationInput =
    sortBy === 'rating'
      ? { technician: { avgRating: sortOrder } }
      : { [sortBy]: sortOrder };

  const [data, total] = await Promise.all([
    prisma.service.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        technician: { select: technicianSelect },
      },
    }),
    prisma.service.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getSingleService = async (id: string) => {
  const service = await prisma.service.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      technician: {
        select: {
          ...technicianSelect,
          experienceYears: true,
          skills: true,
          bio: true,
          availabilities: {
            orderBy: [{ dayOfWeek: 'asc' as const }, { startTime: 'asc' as const }],
          },
        },
      },
    },
  });

  if (!service) {
    throw new AppError(404, 'Service not found');
  }

  return service;
};

const getMyServices = async (userId: string) => {
  const profile = await getTechnicianProfile(userId);

  const result = await prisma.service.findMany({
    where: { technicianId: profile.id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return result;
};

const updateService = async (
  userId: string,
  serviceId: string,
  payload: {
    title?: string;
    description?: string;
    price?: number;
    durationMinutes?: number;
    categoryId?: string;
    isActive?: boolean;
  },
) => {
  const profile = await getTechnicianProfile(userId);

  const service = await prisma.service.findUnique({ where: { id: serviceId } });

  if (!service) {
    throw new AppError(404, 'Service not found');
  }

  if (service.technicianId !== profile.id) {
    throw new AppError(403, 'This is not your service');
  }

  if (payload.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: payload.categoryId },
    });

    if (!category) {
      throw new AppError(404, 'Category not found');
    }
  }

  const result = await prisma.service.update({
    where: { id: serviceId },
    data: payload,
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  return result;
};

const deleteService = async (userId: string, serviceId: string) => {
  const profile = await getTechnicianProfile(userId);

  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    include: { _count: { select: { bookings: true } } },
  });

  if (!service) {
    throw new AppError(404, 'Service not found');
  }

  if (service.technicianId !== profile.id) {
    throw new AppError(403, 'This is not your service');
  }

  // service with bookings cant be deleted, so making it inactive
  if (service._count.bookings > 0) {
    await prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
    });

    return { deactivated: true };
  }

  await prisma.service.delete({ where: { id: serviceId } });

  return { deactivated: false };
};

export const ServiceServices = {
  createService,
  getAllServices,
  getSingleService,
  getMyServices,
  updateService,
  deleteService,
};
