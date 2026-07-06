import { BookingStatus, Prisma, UserRole } from '@prisma/client';
import AppError from '../../errors/AppError';
import { TAuthUser } from '../../interface/common';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';
import {
  activeBookingStatuses,
  allowedStatusTransitions,
  cancellableStatuses,
} from './booking.constant';

// technician slots are saved in bd time (UTC+6)
const BD_OFFSET = 6 * 60 * 60 * 1000;

const getBdDayAndTime = (date: Date) => {
  const bdDate = new Date(date.getTime() + BD_OFFSET);

  return {
    day: bdDate.getUTCDay(),
    time: bdDate.toISOString().slice(11, 16),
  };
};

const bookingInclude = {
  service: {
    select: {
      id: true,
      title: true,
      price: true,
      durationMinutes: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  },
  technician: {
    select: {
      id: true,
      city: true,
      avgRating: true,
      user: { select: { id: true, name: true, phone: true, email: true } },
    },
  },
  customer: { select: { id: true, name: true, phone: true, email: true } },
  payment: true,
  review: true,
};

const createBooking = async (
  customerId: string,
  payload: {
    serviceId: string;
    scheduledAt: string;
    address: string;
    note?: string;
  },
) => {
  const service = await prisma.service.findUnique({
    where: { id: payload.serviceId },
    include: { technician: { include: { user: true, availabilities: true } } },
  });

  if (!service) {
    throw new AppError(404, 'Service not found');
  }

  if (!service.isActive) {
    throw new AppError(400, 'This service is not available');
  }

  if (service.technician.user.status !== 'ACTIVE') {
    throw new AppError(400, 'This technician is not active');
  }

  if (!service.technician.isAvailable) {
    throw new AppError(400, 'Technician is not taking bookings now');
  }

  if (service.technician.userId === customerId) {
    throw new AppError(400, 'You can not book your own service');
  }

  const start = new Date(payload.scheduledAt);
  const end = new Date(start.getTime() + service.durationMinutes * 60 * 1000);

  // check technician availability
  const slots = service.technician.availabilities;
  // console.log(slots);

  if (slots.length > 0) {
    const { day, time } = getBdDayAndTime(start);

    const isAvailable = slots.some(
      (slot) =>
        slot.dayOfWeek === day && time >= slot.startTime && time < slot.endTime,
    );

    if (!isAvailable) {
      throw new AppError(400, 'Technician is not available at this time');
    }
  }

  // check if technician already has another booking in this time
  const nearbyBookings = await prisma.booking.findMany({
    where: {
      technicianId: service.technicianId,
      status: { in: activeBookingStatuses },
      scheduledAt: {
        gte: new Date(start.getTime() - 24 * 60 * 60 * 1000),
        lte: new Date(end.getTime() + 24 * 60 * 60 * 1000),
      },
    },
    include: { service: { select: { durationMinutes: true } } },
  });

  const hasConflict = nearbyBookings.some((booking) => {
    const bookedStart = booking.scheduledAt.getTime();
    const bookedEnd = bookedStart + booking.service.durationMinutes * 60 * 1000;

    return start.getTime() < bookedEnd && end.getTime() > bookedStart;
  });

  if (hasConflict) {
    throw new AppError(409, 'Technician already has a booking at this time');
  }

  // TODO: send notification to technician
  const result = await prisma.booking.create({
    data: {
      customerId,
      technicianId: service.technicianId,
      serviceId: service.id,
      scheduledAt: start,
      address: payload.address,
      note: payload.note,
      price: service.price,
    },
    include: bookingInclude,
  });

  return result;
};

const getMyBookings = async (
  customerId: string,
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const status = filters.status as BookingStatus | undefined;

  const where: Prisma.BookingWhereInput = { customerId };

  if (status) {
    where.status = status;
  }

  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getTechnicianBookings = async (
  userId: string,
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const status = filters.status as BookingStatus | undefined;

  const where: Prisma.BookingWhereInput = { technicianId: profile.id };

  if (status) {
    where.status = status;
  }

  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getSingleBooking = async (user: TAuthUser, bookingId: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { ...bookingInclude, technician: { include: { user: true } } },
  });

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const isCustomer = booking.customerId === user.userId;
  const isTechnician = booking.technician.userId === user.userId;
  const isAdmin = user.role === UserRole.ADMIN;

  if (!isCustomer && !isTechnician && !isAdmin) {
    throw new AppError(403, 'You are not allowed to see this booking');
  }

  return booking;
};

const cancelBooking = async (
  customerId: string,
  bookingId: string,
  cancelReason?: string,
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.customerId !== customerId) {
    throw new AppError(403, 'This is not your booking');
  }

  if (!cancellableStatuses.includes(booking.status)) {
    throw new AppError(
      400,
      `Booking can not be cancelled when status is ${booking.status}`,
    );
  }

  // TODO: refund the money if booking is already PAID
  const result = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.CANCELLED, cancelReason },
    include: bookingInclude,
  });

  return result;
};

const updateBookingStatus = async (
  userId: string,
  bookingId: string,
  status: BookingStatus,
) => {
  const profile = await prisma.technicianProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new AppError(404, 'Technician profile not found');
  }

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.technicianId !== profile.id) {
    throw new AppError(403, 'This booking is not assigned to you');
  }

  if (!allowedStatusTransitions[booking.status].includes(status)) {
    throw new AppError(
      400,
      `Can not change status from ${booking.status} to ${status}`,
    );
  }

  const result = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status,
      completedAt: status === BookingStatus.COMPLETED ? new Date() : undefined,
    },
    include: bookingInclude,
  });

  return result;
};

const getAllBookings = async (
  filters: Record<string, unknown>,
  options: Record<string, unknown>,
) => {
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const status = filters.status as BookingStatus | undefined;
  const search = filters.search as string | undefined;

  const where: Prisma.BookingWhereInput = {};

  if (status) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { customer: { name: { contains: search, mode: 'insensitive' } } },
      { customer: { email: { contains: search, mode: 'insensitive' } } },
      { service: { title: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: bookingInclude,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

export const BookingServices = {
  createBooking,
  getMyBookings,
  getTechnicianBookings,
  getSingleBooking,
  cancelBooking,
  updateBookingStatus,
  getAllBookings,
};
