import { BookingStatus } from '@prisma/client';

// REQUESTED -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED
export const allowedStatusTransitions: Record<BookingStatus, BookingStatus[]> =
  {
    REQUESTED: [BookingStatus.ACCEPTED, BookingStatus.DECLINED],
    ACCEPTED: [], // customer have to pay first
    DECLINED: [],
    PAID: [BookingStatus.IN_PROGRESS],
    IN_PROGRESS: [BookingStatus.COMPLETED],
    COMPLETED: [],
    CANCELLED: [],
  };

export const activeBookingStatuses: BookingStatus[] = [
  BookingStatus.REQUESTED,
  BookingStatus.ACCEPTED,
  BookingStatus.PAID,
  BookingStatus.IN_PROGRESS,
];

export const cancellableStatuses: BookingStatus[] = [
  BookingStatus.REQUESTED,
  BookingStatus.ACCEPTED,
  BookingStatus.PAID,
];
