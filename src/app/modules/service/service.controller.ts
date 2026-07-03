import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { ServiceServices } from './service.service';

const createService = catchAsync(async (req, res) => {
  const result = await ServiceServices.createService(req.user.userId, req.body);

  sendResponse(res, {
    statusCode: 201,
    message: 'Service Created Successfully',
    data: result,
  });
});

const getAllServices = catchAsync(async (req, res) => {
  const filters = pick(req.query, [
    'search',
    'categoryId',
    'category',
    'city',
    'minPrice',
    'maxPrice',
    'minRating',
  ]);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await ServiceServices.getAllServices(filters, options);

  sendResponse(res, {
    statusCode: 200,
    message: 'Services retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getSingleService = catchAsync(async (req, res) => {
  const result = await ServiceServices.getSingleService(req.params.id);

  sendResponse(res, {
    statusCode: 200,
    message: 'Service retrieved successfully',
    data: result,
  });
});

const getMyServices = catchAsync(async (req, res) => {
  const result = await ServiceServices.getMyServices(req.user.userId);

  sendResponse(res, {
    statusCode: 200,
    message: 'Your services retrieved successfully',
    data: result,
  });
});

const updateService = catchAsync(async (req, res) => {
  const result = await ServiceServices.updateService(
    req.user.userId,
    req.params.id,
    req.body,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Service updated successfully',
    data: result,
  });
});

const deleteService = catchAsync(async (req, res) => {
  const result = await ServiceServices.deleteService(
    req.user.userId,
    req.params.id,
  );

  sendResponse(res, {
    statusCode: 200,
    message: result.deactivated
      ? 'Service has bookings, so it is deactivated'
      : 'Service deleted successfully',
    data: null,
  });
});

export const ServiceControllers = {
  createService,
  getAllServices,
  getSingleService,
  getMyServices,
  updateService,
  deleteService,
};
