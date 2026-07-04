import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { BookingServices } from './booking.service';

const createBooking = catchAsync(async (req, res) => {
  const result = await BookingServices.createBooking(req.user.userId, req.body);

  sendResponse(res, {
    statusCode: 201,
    message: 'Booking request sent successfully',
    data: result,
  });
});

const getMyBookings = catchAsync(async (req, res) => {
  const filters = pick(req.query, ['status']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await BookingServices.getMyBookings(
    req.user.userId,
    filters,
    options,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Bookings retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getTechnicianBookings = catchAsync(async (req, res) => {
  const filters = pick(req.query, ['status']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await BookingServices.getTechnicianBookings(
    req.user.userId,
    filters,
    options,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Technician bookings retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getSingleBooking = catchAsync(async (req, res) => {
  const result = await BookingServices.getSingleBooking(
    req.user,
    req.params.id,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Booking retrieved successfully',
    data: result,
  });
});

const cancelBooking = catchAsync(async (req, res) => {
  const result = await BookingServices.cancelBooking(
    req.user.userId,
    req.params.id,
    req.body?.cancelReason,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Booking cancelled successfully',
    data: result,
  });
});

const updateBookingStatus = catchAsync(async (req, res) => {
  const result = await BookingServices.updateBookingStatus(
    req.user.userId,
    req.params.id,
    req.body.status,
  );

  sendResponse(res, {
    statusCode: 200,
    message: `Booking status updated to ${result.status}`,
    data: result,
  });
});

const getAllBookings = catchAsync(async (req, res) => {
  const filters = pick(req.query, ['status', 'search']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await BookingServices.getAllBookings(filters, options);

  sendResponse(res, {
    statusCode: 200,
    message: 'All bookings retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

export const BookingControllers = {
  createBooking,
  getMyBookings,
  getTechnicianBookings,
  getSingleBooking,
  cancelBooking,
  updateBookingStatus,
  getAllBookings,
};
