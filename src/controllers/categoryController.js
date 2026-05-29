import CategoryService from '../services/CategoryService.js';
import ImageService from '../services/ImageService.js';
import { catchAsync } from "../utils/catchAsync.js";
import { Restaurant } from '../models/Restaurant.js';

export const getCategories = catchAsync(async (req, res) => {
  let restaurantId = req.user?.restaurantId || req.query.restaurantId;

  if (!restaurantId) {
    // Tiện test Postman & Hỗ trợ khách xem khi chưa gửi kèm ID
    const firstRestaurant = await Restaurant.findOne({});
    if (firstRestaurant) {
      restaurantId = firstRestaurant._id;
    } else {
      restaurantId = "6640822a1234567890abcdef"; // ID mặc định mẫu
    }
  }

  const categories = await CategoryService.getCategories(restaurantId);
  res.json(categories);
});

export const getCategoryById = catchAsync(async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const category = await CategoryService.getCategoryById(req.params.id, restaurantId);
  res.json(category);
});

export const createCategory = catchAsync(async (req, res) => {
  let categoryData = req.body;
  const restaurantId = req.user.restaurantId;
  
  if (req.body.data && typeof req.body.data === 'string') {
    categoryData = JSON.parse(req.body.data);
  }
  
  categoryData.restaurantId = restaurantId;
  
  if (req.file) {
    const savedImage = await ImageService.saveImage(req.file);
    categoryData.image = savedImage.id;
  }

  const category = await CategoryService.createCategory(categoryData, req.io);
  res.status(201).json(category);
});

export const updateCategory = catchAsync(async (req, res) => {
  let categoryData = req.body;
  const restaurantId = req.user.restaurantId;
  
  if (req.body.data && typeof req.body.data === 'string') {
    categoryData = JSON.parse(req.body.data);
  }
  
  categoryData.restaurantId = restaurantId;
  
  if (req.file) {
    const savedImage = await ImageService.saveImage(req.file);
    categoryData.image = savedImage.id;
  }

  const category = await CategoryService.updateCategory(req.params.id, categoryData, req.io);
  res.json(category);
});

export const deleteCategory = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const category = await CategoryService.deleteCategory(req.params.id, restaurantId, req.io);
  res.json({ message: 'Category deleted', category });
});
