import catchAsync from '../../utils/catchAsync';
import pick from '../../utils/pick';
import sendResponse from '../../utils/sendResponse';
import { ReviewServices } from './review.service';

const createReview = catchAsync(async (req, res) => {
  const result = await ReviewServices.createReview(req.user.userId, req.body);

  sendResponse(res, {
    statusCode: 201,
    message: 'Review created succesfully',
    data: result,
  });
});

const getTechnicianReviews = catchAsync(async (req, res) => {
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await ReviewServices.getTechnicianReviews(
    req.params.technicianId,
    options,
  );

  sendResponse(res, {
    statusCode: 200,
    message: 'Reviews retrieved successfully',
    meta: result.meta,
    data: result.data,
  });
});

const getMyReviews = catchAsync(async (req, res) => {
  const result = await ReviewServices.getMyReviews(req.user.userId);

  sendResponse(res, {
    statusCode: 200,
    message: 'Your reviews retrieved successfully',
    data: result,
  });
});

export const ReviewControllers = {
  createReview,
  getTechnicianReviews,
  getMyReviews,
};
