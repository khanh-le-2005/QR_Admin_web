import { Shift } from "../models/Shift.js";
import { Order } from "../models/Order.js";
import { BadRequestError, NotFoundError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";

// ============================================================
// Mở ca làm việc (Open Shift)
// Body: { startingCash: number }
// ============================================================
export const openShift = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const userId = req.user.id;
  const { startingCash } = req.body;

  // Kiểm tra xem đã có ca nào đang mở chưa
  const existingShift = await Shift.findOne({ restaurantId, status: "open" });
  if (existingShift) {
    throw new BadRequestError("Hiện đang có một ca làm việc mở. Vui lòng đóng ca trước khi mở ca mới.");
  }

  const shift = new Shift({
    restaurantId,
    userId,
    startingCash: startingCash || 0,
    expectedCash: startingCash || 0,
  });

  await shift.save();

  res.status(201).json({
    message: "Mở ca làm việc thành công",
    shift,
  });
});

// ============================================================
// Lấy ca đang hoạt động (kèm doanh thu tiền mặt tạm tính)
// ============================================================
export const getCurrentShift = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const shift = await Shift.findOne({ restaurantId, status: "open" }).populate("userId", "name email");

  if (!shift) {
    return res.json({ message: "Không có ca làm việc nào đang mở", shift: null });
  }

  // Tính toán doanh thu tiền mặt live
  const cashOrders = await Order.find({
    restaurantId,
    status: "completed",
    paymentMethod: "cash",
    completedAt: { $gte: shift.startTime },
  });

  const totalCashEarned = cashOrders.reduce((sum, order) => sum + (order.grandTotal || order.finalTotal || order.total), 0);
  shift.expectedCash = shift.startingCash + totalCashEarned;

  res.json({
    shift,
    liveCashEarned: totalCashEarned,
  });
});

// ============================================================
// Đóng ca làm việc (Close Shift)
// Body: { actualCash: number, notes: string }
// ============================================================
export const closeShift = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { actualCash, notes } = req.body;

  const shift = await Shift.findOne({ restaurantId, status: "open" });
  if (!shift) {
    throw new BadRequestError("Không có ca làm việc nào đang mở để đóng.");
  }

  if (actualCash === undefined || actualCash === null) {
    throw new BadRequestError("Vui lòng nhập số tiền mặt thực tế kiểm đếm được.");
  }

  // 1. Tính tổng tiền mặt thu được trong ca
  const cashOrders = await Order.find({
    restaurantId,
    status: "completed",
    paymentMethod: "cash",
    completedAt: { $gte: shift.startTime },
  });

  const totalCashEarned = cashOrders.reduce((sum, order) => sum + (order.grandTotal || order.finalTotal || order.total), 0);
  
  // 2. Tính toán kỳ vọng và độ lệch
  const expectedCash = shift.startingCash + totalCashEarned;
  const difference = Number(actualCash) - expectedCash;

  // 3. Ràng buộc giải trình nếu có chênh lệch
  if (difference !== 0 && (!notes || notes.trim() === "")) {
    throw new BadRequestError(`Có sự chênh lệch tiền mặt (${difference}đ). Bắt buộc phải nhập ghi chú giải trình!`);
  }

  // 4. Cập nhật và đóng ca
  shift.endTime = new Date();
  shift.expectedCash = expectedCash;
  shift.actualCash = Number(actualCash);
  shift.difference = difference;
  shift.notes = notes;
  shift.status = "closed";

  await shift.save();

  res.json({
    message: "Đóng ca làm việc thành công",
    shift,
  });
});

// ============================================================
// Xem lịch sử ca làm việc
// ============================================================
export const getShifts = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { page = 1, limit = 20, startDate, endDate } = req.query;

  const query = { restaurantId, status: "closed" };
  if (startDate && endDate) {
    query.startTime = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }

  const total = await Shift.countDocuments(query);
  const shifts = await Shift.find(query)
    .populate("userId", "name email")
    .sort({ startTime: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    shifts,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit),
  });
});
