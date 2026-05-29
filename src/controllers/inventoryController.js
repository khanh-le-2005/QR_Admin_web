import { Ingredient } from '../models/Ingredient.js';
import { StockImportTicket } from '../models/StockImportTicket.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

// Lấy danh sách nguyên vật liệu của quán
export const getIngredients = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { category, search } = req.query;

  const filter = { restaurantId };
  if (category) {
    filter.category = category;
  }
  if (search) {
    filter.name = { $regex: search, $options: 'i' };
  }

  const ingredients = await Ingredient.find(filter).sort({ name: 1 });

  // Map thêm trường status chỉ báo màu sắc trạng thái kho
  const mappedIngredients = ingredients.map(ing => {
    const ingObj = ing.toObject();
    let status = 'success'; // An toàn (Xanh)
    if (ing.quantity <= 0) {
      status = 'danger'; // Đã hết (Đỏ)
    } else if (ing.quantity <= ing.minStockAlert) {
      status = 'warning'; // Sắp hết (Vàng)
    }
    return { ...ingObj, status };
  });

  res.json({ success: true, data: mappedIngredients });
});

// Thêm nguyên liệu mới
export const createIngredient = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { name, category, quantity, unit, minStockAlert } = req.body;

  if (!name || !category || !unit) {
    throw new BadRequestError('Vui lòng cung cấp đầy đủ thông tin: tên, nhóm, và đơn vị tính');
  }

  const ingredient = new Ingredient({
    restaurantId,
    name,
    category,
    quantity: quantity || 0,
    unit,
    minStockAlert: minStockAlert !== undefined ? minStockAlert : 5
  });

  await ingredient.save();
  res.status(201).json({ success: true, data: ingredient });
});

// Cập nhật thông tin nguyên liệu
export const updateIngredient = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;
  const { name, category, quantity, unit, minStockAlert } = req.body;

  const ingredient = await Ingredient.findOne({ _id: id, restaurantId });
  if (!ingredient) {
    throw new NotFoundError('Không tìm thấy nguyên vật liệu này');
  }

  if (name !== undefined) ingredient.name = name;
  if (category !== undefined) ingredient.category = category;
  if (quantity !== undefined) ingredient.quantity = quantity;
  if (unit !== undefined) ingredient.unit = unit;
  if (minStockAlert !== undefined) ingredient.minStockAlert = minStockAlert;

  await ingredient.save();
  res.json({ success: true, data: ingredient });
});

// Xóa nguyên liệu
export const deleteIngredient = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;

  const ingredient = await Ingredient.findOneAndDelete({ _id: id, restaurantId });
  if (!ingredient) {
    throw new NotFoundError('Không tìm thấy nguyên vật liệu này');
  }

  res.json({ success: true, message: 'Đã xóa nguyên vật liệu thành công' });
});

// Lập phiếu nhập kho nhanh (cộng dồn số lượng)
export const importStock = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const importedBy = req.user.id;
  const { ingredientId, quantityImported, pricePerUnit, supplier, expiryDate, notes } = req.body;

  if (!ingredientId || !quantityImported || !pricePerUnit) {
    throw new BadRequestError('Vui lòng cung cấp nguyên liệu, số lượng nhập, và đơn giá');
  }

  const ingredient = await Ingredient.findOne({ _id: ingredientId, restaurantId });
  if (!ingredient) {
    throw new NotFoundError('Không tìm thấy nguyên vật liệu này tại quán');
  }

  // 1. Tạo phiếu nhập kho
  const ticket = new StockImportTicket({
    restaurantId,
    ingredientId,
    quantityImported,
    pricePerUnit,
    supplier,
    expiryDate,
    importedBy,
    notes
  });
  await ticket.save();

  // 2. Cộng dồn số lượng vào kho nguyên liệu
  ingredient.quantity += Number(quantityImported);
  await ingredient.save();

  res.status(201).json({
    success: true,
    message: 'Nhập kho thành công',
    data: {
      ticket,
      updatedQuantity: ingredient.quantity
    }
  });
});

// Lấy lịch sử phiếu nhập kho
export const getImportTickets = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;

  const tickets = await StockImportTicket.find({ restaurantId })
    .populate('ingredientId', 'name unit')
    .populate('importedBy', 'name email')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: tickets });
});
