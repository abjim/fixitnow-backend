import { PaymentStatus, UserRole } from '@prisma/client';
import prisma from '../../shared/prisma';

const getDashboardStats = async () => {
  const [
    totalCustomers,
    totalTechnicians,
    bannedUsers,
    totalCategories,
    totalServices,
    totalBookings,
    bookingsByStatus,
    paymentSummary,
    recentBookings,
  ] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
    prisma.user.count({ where: { role: UserRole.TECHNICIAN } }),
    prisma.user.count({ where: { status: 'BANNED' } }),
    prisma.category.count(),
    prisma.service.count(),
    prisma.booking.count(),
    prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
        service: { select: { id: true, title: true } },
      },
    }),
  ]);

  return {
    users: {
      customers: totalCustomers,
      technicians: totalTechnicians,
      banned: bannedUsers,
    },
    catalog: {
      categories: totalCategories,
      services: totalServices,
    },
    bookings: {
      total: totalBookings,
      byStatus: bookingsByStatus.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
    },
    revenue: {
      totalPaid: paymentSummary._sum.amount ?? 0,
      paidCount: paymentSummary._count._all,
      currency: 'BDT',
    },
    recentBookings,
  };
};

export const AdminServices = {
  getDashboardStats,
};
