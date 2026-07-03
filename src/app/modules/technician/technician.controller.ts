import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { TechnicianServices } from './technician.service';

const getAllTechnicians = catchAsync(async (req, res) => {
  const filters = pick(req.query, [
    'search',
    'city',
    'categoryId',
    'minRating',
    'maxRate',
    'isAvailable',
  ]);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await TechnicianServices.getAllTechnicians(filters, options);

  sendResponse(res, {
    statusCode: 200,
    message: 'Technicians retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getSingleTechnician = catchAsync(async (req, res) => {
  const result = await TechnicianServices.getSingleTechnician(req.params.id);

  sendResponse(res, {
    statusCode: 200,
    message: 'Technician retrieved successfully',
    data: result,
  });
});

const getMyProfile = catchAsync(async (req, res) => {
  const result = await TechnicianServices.getMyProfile(req.user.userId);

  sendResponse(res, {
    statusCode: 200,
    message: 'Technician profile retrieved successfully',
    data: result,
  });
});

const updateMyProfile = catchAsync(async (req, res) => {
  const result = await TechnicianServices.updateMyProfile(
    req.user.userId,
    req.body,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Technician profile updated successfully',
    data: result,
  });
});

const getMyAvailability = catchAsync(async (req, res) => {
  const result = await TechnicianServices.getMyAvailability(req.user.userId);

  sendResponse(res, {
    statusCode: 200,
    message: 'Availability retrieved successfully',
    data: result,
  });
});

const updateMyAvailability = catchAsync(async (req, res) => {
  const result = await TechnicianServices.updateMyAvailability(
    req.user.userId,
    req.body.slots,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Availability updated successfully',
    data: result,
  });
});

export const TechnicianControllers = {
  getAllTechnicians,
  getSingleTechnician,
  getMyProfile,
  updateMyProfile,
  getMyAvailability,
  updateMyAvailability,
};
