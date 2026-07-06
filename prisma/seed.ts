import {
  BookingStatus,
  PaymentProvider,
  PaymentStatus,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@fixitnow.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@1234';
const CUSTOMER_PASSWORD = 'Customer@123';
const TECHNICIAN_PASSWORD = 'Tech@1234';

// date after x days from today, hour is in bd time
const at =(daysFromToday: number, bdHour: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  date.setUTCHours(bdHour - 6, 0, 0, 0);

  return date;
};

// saturday to thursday, friday is off
const weeklySlots = [6, 0, 1, 2, 3, 4].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '09:00',
  endTime: '18:00',
}));

const clearDatabase = async () => {
  // delete child tables first
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.service.deleteMany();
  await prisma.technicianProfile.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
};

const main = async () => {
  console.log('Clearing old data...');
  await clearDatabase();

  const [adminPassword, customerPassword, technicianPassword] =
    await Promise.all([
      bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS),
      bcrypt.hash(CUSTOMER_PASSWORD, SALT_ROUNDS),
      bcrypt.hash(TECHNICIAN_PASSWORD, SALT_ROUNDS),
    ]);

  console.log('Creating admin...');
  const admin = await prisma.user.create({
    data: {
      name: 'FixItNow Admin',
      email: ADMIN_EMAIL.toLowerCase(),
      password: adminPassword,
      phone: '01711000000',
      address: 'Banani, Dhaka',
      role: UserRole.ADMIN,
    },
  });

  console.log('Creating categories...');
  const categoryData = [
    {
      name: 'Plumbing',
      slug: 'plumbing',
      description: 'Pipe leaks, basin, commode and water line works',
      icon: 'wrench',
    },
    {
      name: 'Electrical',
      slug: 'electrical',
      description: 'Wiring, switch board, fan and light installation',
      icon: 'bolt',
    },
    {
      name: 'Cleaning',
      slug: 'cleaning',
      description: 'Home, kitchen and after rent deep cleaning',
      icon: 'broom',
    },
    {
      name: 'Painting',
      slug: 'painting',
      description: 'Interior and exterior wall painting',
      icon: 'brush',
    },
    {
      name: 'AC Repair',
      slug: 'ac-repair',
      description: 'AC servicing, gas refill and installation',
      icon: 'snowflake',
    },
    {
      name: 'Appliance Repair',
      slug: 'appliance-repair',
      description: 'Fridge, washing machine and oven repair',
      icon: 'plug',
    },
  ];

  const categories = await Promise.all(
    categoryData.map((category) => prisma.category.create({ data: category })),
  );

  const categoryBySlug = Object.fromEntries(
    categories.map((category) => [category.slug, category]),
  );

  console.log('Creating customers...');
  const customerData = [
    {
      name: 'Tanvir Ahmed',
      email: 'customer@fixitnow.com',
      phone: '01712345678',
      address: 'House 12, Road 5, Dhanmondi, Dhaka',
    },
    {
      name: 'Sadia Islam',
      email: 'sadia@fixitnow.com',
      phone: '01812345678',
      address: 'Flat 4B, Mirpur 10, Dhaka',
    },
    {
      name: 'Mehedi Hasan',
      email: 'mehedi@fixitnow.com',
      phone: '01912345678',
      address: 'GEC Circle, Chattogram',
    },
  ];

  const customers = await Promise.all(
    customerData.map((customer) =>
      prisma.user.create({
        data: { ...customer, password: customerPassword, role: UserRole.CUSTOMER },
      }),
    ),
  );

  console.log('Creating technicians with profiles and services...');
  const technicianData = [
    {
      name: 'Rakib Hasan',
      email: 'rakib@fixitnow.com',
      phone: '01711111111',
      address: 'Mohammadpur, Dhaka',
      profile: {
        city: 'Dhaka',
        serviceArea: 'Mohammadpur, Dhanmondi, Shyamoli',
        bio: 'Licensed plumber, 6 years of experience in residential works.',
        experienceYears: 6,
        hourlyRate: 450,
        skills: ['pipe fitting', 'leak repair', 'commode installation'],
      },
      services: [
        {
          title: 'Water Pipe Leak Repair',
          description:
            'Finding and fixing water leaks in kitchen, bathroom or roof pipe lines.',
          price: 900,
          durationMinutes: 90,
          categorySlug: 'plumbing',
        },
        {
          title: 'Commode and Basin Installation',
          description:
            'New commode or basin setup including fittings and sealing work.',
          price: 1500,
          durationMinutes: 120,
          categorySlug: 'plumbing',
        },
      ],
    },
    {
      name: 'Sumon Mia',
      email: 'sumon@fixitnow.com',
      phone: '01722222222',
      address: 'Uttara, Dhaka',
      profile: {
        city: 'Dhaka',
        serviceArea: 'Uttara, Airport, Khilkhet',
        bio: 'Electrician working on home wiring and switchboard problems.',
        experienceYears: 4,
        hourlyRate: 500,
        skills: ['house wiring', 'switch board', 'fan installation'],
      },
      services: [
        {
          title: 'Switch Board Repair',
          description:
            'Repair or replacement of a faulty switch board, socket and circuit line.',
          price: 700,
          durationMinutes: 60,
          categorySlug: 'electrical',
        },
        {
          title: 'Ceiling Fan Installation',
          description:
            'Full ceiling fan installation with hook, regulator and wiring check.',
          price: 600,
          durationMinutes: 60,
          categorySlug: 'electrical',
        },
      ],
    },
    {
      name: 'Nusrat Jahan',
      email: 'nusrat@fixitnow.com',
      phone: '01733333333',
      address: 'Agrabad, Chattogram',
      profile: {
        city: 'Chattogram',
        serviceArea: 'Agrabad, GEC, Khulshi',
        bio: 'Deep cleaning specialist with a trained 3 member team.',
        experienceYears: 3,
        hourlyRate: 350,
        skills: ['deep cleaning', 'kitchen cleaning', 'after rent cleaning'],
      },
      services: [
        {
          title: 'Full Home Deep Cleaning',
          description:
            'Room, kitchen and bathroom deep cleaning for a two bedroom flat.',
          price: 2500,
          durationMinutes: 240,
          categorySlug: 'cleaning',
        },
      ],
    },
    {
      name: 'Arif Chowdhury',
      email: 'arif@fixitnow.com',
      phone: '01744444444',
      address: 'Bashundhara, Dhaka',
      profile: {
        city: 'Dhaka',
        serviceArea: 'Bashundhara, Badda, Gulshan',
        bio: 'AC technician, worked 8 years with split and window units.',
        experienceYears: 8,
        hourlyRate: 700,
        skills: ['ac servicing', 'gas refill', 'ac installation'],
      },
      services: [
        {
          title: 'Split AC Servicing',
          description:
            'Complete indoor and outdoor unit servicing with filter cleaning.',
          price: 1800,
          durationMinutes: 120,
          categorySlug: 'ac-repair',
        },
        {
          title: 'AC Gas Refill',
          description: 'Gas pressure check and refill for split or window AC.',
          price: 3000,
          durationMinutes: 90,
          categorySlug: 'ac-repair',
        },
      ],
    },
  ];

  const technicians = [];

  for (const item of technicianData) {
    const user = await prisma.user.create({
      data: {
        name: item.name,
        email: item.email,
        phone: item.phone,
        address: item.address,
        password: technicianPassword,
        role: UserRole.TECHNICIAN,
        technicianProfile: {
          create: {
            ...item.profile,
            availabilities: { create: weeklySlots },
            services: {
              create: item.services.map((service) => ({
                title: service.title,
                description: service.description,
                price: service.price,
                durationMinutes: service.durationMinutes,
                categoryId: categoryBySlug[service.categorySlug].id,
              })),
            },
          },
        },
      },
      include: {
        technicianProfile: { include: { services: true } },
      },
    });

    technicians.push(user);
  }

  console.log('Creating bookings, payments and a review...');

  const rakib = technicians[0].technicianProfile!;
  const sumon = technicians[1].technicianProfile!;
  const nusrat = technicians[2].technicianProfile!;
  const arif = technicians[3].technicianProfile!;

  // completed booking with payment and review
  const completedBooking = await prisma.booking.create({
    data: {
      customerId: customers[0].id,
      technicianId: rakib.id,
      serviceId: rakib.services[0].id,
      scheduledAt: at(-6, 11),
      address: customerData[0].address,
      note: 'Kitchen pipe is leaking since last week.',
      price: rakib.services[0].price,
      status: BookingStatus.COMPLETED,
      completedAt: at(-6, 13),
    },
  });

  await prisma.payment.create({
    data: {
      transactionId: 'FIX-SEED-SSL-0001',
      bookingId: completedBooking.id,
      customerId: customers[0].id,
      amount: completedBooking.price,
      provider: PaymentProvider.SSLCOMMERZ,
      status: PaymentStatus.COMPLETED,
      gatewaySessionId: 'seed-session-ssl-0001',
      gatewayPaymentId: 'seed-bank-tran-0001',
      paidAt: at(-6, 12),
    },
  });

  await prisma.review.create({
    data: {
      bookingId: completedBooking.id,
      customerId: customers[0].id,
      technicianId: rakib.id,
      rating: 5,
      comment: 'Came on time and fixed the leak properly. Highly recommended.',
    },
  });

  await prisma.technicianProfile.update({
    where: { id: rakib.id },
    data: { avgRating: 5, totalReviews: 1 },
  });

  // accepted booking, can be used for testing payment
  await prisma.booking.create({
    data: {
      customerId: customers[1].id,
      technicianId: sumon.id,
      serviceId: sumon.services[0].id,
      scheduledAt: at(3, 10),
      address: customerData[1].address,
      note: 'Two switch boards are not working.',
      price: sumon.services[0].price,
      status: BookingStatus.ACCEPTED,
    },
  });

  // new booking request
  await prisma.booking.create({
    data: {
      customerId: customers[0].id,
      technicianId: nusrat.id,
      serviceId: nusrat.services[0].id,
      scheduledAt: at(4, 14),
      address: customerData[0].address,
      price: nusrat.services[0].price,
      status: BookingStatus.REQUESTED,
    },
  });

  // paid booking
  const paidBooking = await prisma.booking.create({
    data: {
      customerId: customers[2].id,
      technicianId: arif.id,
      serviceId: arif.services[0].id,
      scheduledAt: at(2, 16),
      address: customerData[2].address,
      price: arif.services[0].price,
      status: BookingStatus.PAID,
    },
  });

  await prisma.payment.create({
    data: {
      transactionId: 'FIX-SEED-STRIPE-0002',
      bookingId: paidBooking.id,
      customerId: customers[2].id,
      amount: paidBooking.price,
      provider: PaymentProvider.STRIPE,
      status: PaymentStatus.COMPLETED,
      gatewaySessionId: 'cs_test_seed_0002',
      gatewayPaymentId: 'pi_test_seed_0002',
      paidAt: at(-1, 18),
    },
  });

  console.log('\nSeeding finished.');
  console.log('---------------------------------------------');
  console.log(`Admin      : ${admin.email} / ${ADMIN_PASSWORD}`);
  console.log(`Customer   : customer@fixitnow.com / ${CUSTOMER_PASSWORD}`);
  console.log(`Technician : rakib@fixitnow.com / ${TECHNICIAN_PASSWORD}`);
  console.log('---------------------------------------------');
};

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
