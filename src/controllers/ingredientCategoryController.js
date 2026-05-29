import { IngredientCategory } from '../models/IngredientCategory.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';
import AuditLogService from '../services/AuditLogService.js';

// Lấy danh sách nhóm nguyên vật liệu
export const getIngredientCategories = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const categories = await IngredientCategory.find({ restaurantId }).sort({ name: 1 });
  res.json({ success: true, data: categories });
});

// Thêm nhóm nguyên vật liệu mới
export const createIngredientCategory = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { name, description } = req.body;

  if (!name) {
    throw new BadRequestError('Vui lòng cung cấp tên nhóm nguyên vật liệu');
  }

  const existing = await IngredientCategory.findOne({ restaurantId, name: name.trim() });
  if (existing) {
    throw new BadRequestError('Nhóm nguyên vật liệu này đã tồn tại');
  }

  const category = new IngredientCategory({
    restaurantId,
    name: name.trim(),
    description: description ? description.trim() : undefined
  });

  await category.save();

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'CREATE_INGREDIENT_CATEGORY', 'IngredientCategory', category._id, { name });

  res.status(201).json({ success: true, message: 'Thêm nhóm nguyên vật liệu thành công', data: category });
});

// Cập nhật nhóm nguyên vật liệu
export const updateIngredientCategory = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;
  const { name, description } = req.body;

  const category = await IngredientCategory.findOne({ _id: id, restaurantId });
  if (!category) {
    throw new NotFoundError('Không tìm thấy nhóm nguyên vật liệu');
  }

  if (name) {
    const existing = await IngredientCategory.findOne({ 
      restaurantId, 
      name: name.trim(), 
      _id: { $ne: id } 
    });
    if (existing) {
      throw new BadRequestError('Tên nhóm nguyên vật liệu đã bị trùng');
    }
    category.name = name.trim();
  }

  if (description !== undefined) {
    category.description = description.trim();
  }

  await category.save();

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'UPDATE_INGREDIENT_CATEGORY', 'IngredientCategory', id, { name, description });

  res.json({ success: true, message: 'Cập nhật nhóm nguyên vật liệu thành công', data: category });
});

// Xóa nhóm nguyên vật liệu
export const deleteIngredientCategory = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;

  const category = await IngredientCategory.findOneAndDelete({ _id: id, restaurantId });
  if (!category) {
    throw new NotFoundError('Không tìm thấy nhóm nguyên vật liệu để xóa');
  }

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'DELETE_INGREDIENT_CATEGORY', 'IngredientCategory', id, { name: category.name });

  res.json({ success: true, message: 'Đã xóa nhóm nguyên vật liệu thành công' });
});
