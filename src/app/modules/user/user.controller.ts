import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { UserServices } from './user.service';

const updateMyProfile = catchAsync(async (req, res) => {
  const result = await UserServices.updateMyProfile(req.user.userId, req.body);

  sendResponse(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: result,
  });
});

const getAllUsers = catchAsync(async (req, res) => {
  const filters = pick(req.query, ['search', 'role', 'status']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await UserServices.getAllUsers(filters, options);

  sendResponse(res, {
    statusCode: 200,
    message: 'Users retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const updateUserStatus = catchAsync(async (req, res) => {
  const result = await UserServices.updateUserStatus(
    req.user.userId,
    req.params.id,
    req.body.status,
  );

  sendResponse(res, {
    statusCode: 200,
    message: `User status updated to ${result.status}`,
    data: result,
  });
});

export const UserControllers = {
  updateMyProfile,
  getAllUsers,
  updateUserStatus,
};
