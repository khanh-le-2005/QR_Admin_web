import StatsService from '../services/StatsService.js';
import { catchAsync } from "../utils/catchAsync.js";

export const getStats = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { startDate, endDate, employeeId } = req.query;
  
  const stats = await StatsService.getStats(restaurantId, { startDate, endDate, employeeId });
  res.json(stats);
});
