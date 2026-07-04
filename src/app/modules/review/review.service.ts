import { BookingStatus } from '@prisma/client';
import AppError from '../../errors/AppError';
import prisma from '../../shared/prisma';
import calculatePagination from '../../utils/calculatePagination';

const createReview = async (
  customerId: string,
  payload: { bookingId: string; rating: number; comment?: string },
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: payload.bookingId },
    include: { review: true },
  });

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.customerId !== customerId) {
    throw new AppError(403, 'This is not your booking');
  }

  if (booking.status !== BookingStatus.COMPLETED) {
    throw new AppError(400, 'You can review only after the job is completed');
  }

  if (booking.review) {
    throw new AppError(409, 'You already reviewed this booking');
  }

  // create review and update technician avg rating
  const result = await prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        bookingId: booking.id,
        customerId,
        technicianId: booking.technicianId,
        rating: payload.rating,
        comment: payload.comment,
      },
      include: { customer: { select: { id: true, name: true } } },
    });

    const stats = await tx.review.aggregate({
      where: { technicianId: booking.technicianId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    await tx.technicianProfile.update({
      where: { id: booking.technicianId },
      data: {
        avgRating: Number((stats._avg.rating ?? 0).toFixed(1)),
        totalReviews: stats._count._all,
      },
    });

    return review;
  });

  return result;
};

const getTechnicianReviews = async (
  technicianId: string,
  options: Record<string, unknown>,
) => {
  const technician = await prisma.technicianProfile.findUnique({
    where: { id: technicianId },
  });

  if (!technician) {
    throw new AppError(404, 'Technician not found');
  }

  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where: { technicianId },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: { select: { id: true, name: true } },
        booking: { select: { id: true, service: { select: { title: true } } } },
      },
    }),
    prisma.review.count({ where: { technicianId } }),
  ]);

  return {
    meta: { page, limit, total, totalPage: Math.ceil(total / limit) },
    data,
  };
};

const getMyReviews = async (customerId: string) => {
  const result = await prisma.review.findMany({
    where: { customerId },
    include: {
      technician: {
        select: { id: true, user: { select: { id: true, name: true } } },
      },
      booking: { select: { id: true, service: { select: { title: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return result;
};

export const ReviewServices = {
  createReview,
  getTechnicianReviews,
  getMyReviews,
};
