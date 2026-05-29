import WeeklyMenuService from '../services/WeeklyMenuService.js';
import { Restaurant } from '../models/Restaurant.js';
import { catchAsync } from "../utils/catchAsync.js";

// Khách hàng vãng lai (Public) sẽ gọi API này để tải thực đơn của tuần hiện tại
export const getActiveWeeklyMenu = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId || req.user?.restaurantId;
  
  if (!restaurantId) {
    // Fallback để tránh lỗi khi quét QR chưa kèm ID hoặc test Postman
    const firstRestaurant = await Restaurant.findOne({});
    if (firstRestaurant) {
      restaurantId = firstRestaurant._id;
    }
  }

  const activeMenu = await WeeklyMenuService.getActiveWeeklyMenu(restaurantId);
  res.json(activeMenu);
});

// Nội bộ Admin quản lý
export const getWeeklyMenus = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const menus = await WeeklyMenuService.getWeeklyMenus(restaurantId);
  res.json(menus);
});

export const getWeeklyMenuById = catchAsync(async (req, res) => {
  const restaurantId = req.user?.restaurantId;
  const menu = await WeeklyMenuService.getWeeklyMenuById(req.params.id, restaurantId);
  res.json(menu);
});

export const createWeeklyMenu = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const menu = await WeeklyMenuService.createWeeklyMenu({ ...req.body, restaurantId }, req.io);
  res.status(201).json(menu);
});

export const updateWeeklyMenu = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const menu = await WeeklyMenuService.updateWeeklyMenu(req.params.id, { ...req.body, restaurantId }, req.io);
  res.json(menu);
});

export const deleteWeeklyMenu = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  await WeeklyMenuService.deleteWeeklyMenu(req.params.id, restaurantId, req.io);
  res.json({ message: 'Danh sách tuần này đã bị xóa' });
});
