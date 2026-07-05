import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { AdminServices } from './admin.service';

const getDashboardStats = catchAsync(async (req, res) => {
  const result = await AdminServices.getDashboardStats();

  sendResponse(res, {
    statusCode: 200,
    message: 'Dashboard stats retrieved successfully',
    data: result,
  });
});

export const AdminControllers = {
  getDashboardStats,
};
