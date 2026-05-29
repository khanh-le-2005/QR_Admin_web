import { Restaurant } from "../models/Restaurant.js";
import { catchAsync } from "../utils/catchAsync.js";
import { BadRequestError, NotFoundError } from "../utils/AppError.js";

// ============================================================
// GET /api/restaurant/settings
// Lấy toàn bộ cấu hình hiện tại của nhà hàng (admin/staff)
// ============================================================
export const getRestaurantSettings = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;

  const restaurant = await Restaurant.findById(restaurantId).lean();
  if (!restaurant) throw new NotFoundError("Không tìm thấy thông tin nhà hàng");

  res.json({
    settings: restaurant.settings,
    businessHours: restaurant.businessHours,
    gpsValidation: restaurant.gpsValidation,
    taxConfig: restaurant.taxConfig,
  });
});

// ============================================================
// PUT /api/restaurant/settings/hours
// Cập nhật cấu hình giờ hoạt động (admin only)
// Body: { enabled, timezone, schedule: { mon: { open, close, isClosed }, ... } }
// ============================================================
export const updateBusinessHours = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { enabled, timezone, schedule } = req.body;

  // Validate cơ bản: format giờ HH:mm
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const dayKeys = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  if (schedule) {
    for (const day of dayKeys) {
      const daySchedule = schedule[day];
      if (!daySchedule) continue;
      if (daySchedule.isClosed) continue; // Ngày nghỉ, không cần validate giờ

      if (daySchedule.open && !timeRegex.test(daySchedule.open)) {
        throw new BadRequestError(`Giờ mở cửa "${daySchedule.open}" cho ngày ${day} không đúng định dạng HH:mm`);
      }
      if (daySchedule.close && !timeRegex.test(daySchedule.close)) {
        throw new BadRequestError(`Giờ đóng cửa "${daySchedule.close}" cho ngày ${day} không đúng định dạng HH:mm`);
      }
    }
  }

  // Build update object (chỉ cập nhật trường được gửi lên)
  const updateFields = {};
  if (enabled !== undefined) updateFields["businessHours.enabled"] = enabled;
  if (timezone) updateFields["businessHours.timezone"] = timezone;
  if (schedule) {
    for (const day of dayKeys) {
      if (schedule[day] !== undefined) {
        if (schedule[day].open !== undefined)
          updateFields[`businessHours.schedule.${day}.open`] = schedule[day].open;
        if (schedule[day].close !== undefined)
          updateFields[`businessHours.schedule.${day}.close`] = schedule[day].close;
        if (schedule[day].isClosed !== undefined)
          updateFields[`businessHours.schedule.${day}.isClosed`] = schedule[day].isClosed;
      }
    }
  }

  const restaurant = await Restaurant.findByIdAndUpdate(
    restaurantId,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  if (!restaurant) throw new NotFoundError("Không tìm thấy nhà hàng");

  res.json({
    success: true,
    message: "Cập nhật giờ hoạt động thành công",
    businessHours: restaurant.businessHours,
  });
});

// ============================================================
// PUT /api/restaurant/settings/gps
// Cập nhật cấu hình xác thực GPS (admin only)
// Body: { enabled, lat, lng, radiusMeters }
// ============================================================
export const updateGpsValidation = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { enabled, lat, lng, radiusMeters } = req.body;

  // Validate tọa độ
  if (lat !== undefined && (isNaN(lat) || lat < -90 || lat > 90)) {
    throw new BadRequestError("Vĩ độ (lat) không hợp lệ. Giá trị hợp lệ: -90 đến 90");
  }
  if (lng !== undefined && (isNaN(lng) || lng < -180 || lng > 180)) {
    throw new BadRequestError("Kinh độ (lng) không hợp lệ. Giá trị hợp lệ: -180 đến 180");
  }
  if (radiusMeters !== undefined && (isNaN(radiusMeters) || radiusMeters < 10 || radiusMeters > 5000)) {
    throw new BadRequestError("Bán kính cho phép phải từ 10m đến 5000m");
  }

  const updateFields = {};
  if (enabled !== undefined) updateFields["gpsValidation.enabled"] = enabled;
  if (lat !== undefined) updateFields["gpsValidation.lat"] = parseFloat(lat);
  if (lng !== undefined) updateFields["gpsValidation.lng"] = parseFloat(lng);
  if (radiusMeters !== undefined) updateFields["gpsValidation.radiusMeters"] = parseInt(radiusMeters);

  const restaurant = await Restaurant.findByIdAndUpdate(
    restaurantId,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  if (!restaurant) throw new NotFoundError("Không tìm thấy nhà hàng");

  res.json({
    success: true,
    message: "Cập nhật cấu hình GPS thành công",
    gpsValidation: restaurant.gpsValidation,
  });
});

// ============================================================
// PUT /api/restaurant/settings/tax
// Cập nhật cấu hình thuế VAT & phí dịch vụ (admin only)
// Body: { vatEnabled, vatRate, serviceFeeEnabled, serviceFeeRate, applyOnFinalTotal }
// ============================================================
export const updateTaxConfig = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { vatEnabled, vatRate, serviceFeeEnabled, serviceFeeRate, applyOnFinalTotal } = req.body;

  // Validate tỉ lệ thuế
  if (vatRate !== undefined && (isNaN(vatRate) || vatRate < 0 || vatRate > 100)) {
    throw new BadRequestError("Thuế suất VAT phải từ 0% đến 100%");
  }
  if (serviceFeeRate !== undefined && (isNaN(serviceFeeRate) || serviceFeeRate < 0 || serviceFeeRate > 100)) {
    throw new BadRequestError("Phí dịch vụ phải từ 0% đến 100%");
  }

  const updateFields = {};
  if (vatEnabled !== undefined)        updateFields["taxConfig.vatEnabled"]         = vatEnabled;
  if (vatRate !== undefined)           updateFields["taxConfig.vatRate"]            = parseFloat(vatRate);
  if (serviceFeeEnabled !== undefined) updateFields["taxConfig.serviceFeeEnabled"]  = serviceFeeEnabled;
  if (serviceFeeRate !== undefined)    updateFields["taxConfig.serviceFeeRate"]     = parseFloat(serviceFeeRate);
  if (applyOnFinalTotal !== undefined) updateFields["taxConfig.applyOnFinalTotal"]  = applyOnFinalTotal;

  const restaurant = await Restaurant.findByIdAndUpdate(
    restaurantId,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  if (!restaurant) throw new NotFoundError("Không tìm thấy nhà hàng");

  res.json({
    success: true,
    message: "Cập nhật cấu hình thuế thành công",
    taxConfig: restaurant.taxConfig,
  });
});

// ============================================================
// GET /api/restaurant/status  (PUBLIC — Khách dùng để check trạng thái)
// Trả về: isOpen, todaySchedule, gpsRequired, gpsRadius
// Query: ?restaurantId=xxx
// ============================================================
export const getRestaurantStatus = catchAsync(async (req, res) => {
  const restaurantId = req.query.restaurantId;
  if (!restaurantId) throw new BadRequestError("restaurantId là bắt buộc");

  const restaurant = await Restaurant.findById(restaurantId)
    .select("businessHours gpsValidation")
    .lean();

  if (!restaurant) throw new NotFoundError("Không tìm thấy nhà hàng");

  const bh = restaurant.businessHours;
  const gps = restaurant.gpsValidation;

  // Tính isOpen
  let isOpen = true;
  let todaySchedule = null;

  if (bh?.enabled) {
    const timezone = bh.timezone || "Asia/Ho_Chi_Minh";
    const now = new Date();
    const localStr = now.toLocaleString("en-US", { timeZone: timezone });
    const localDate = new Date(localStr);
    const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const dayKey = dayKeys[localDate.getDay()];
    const daySchedule = bh.schedule?.[dayKey];

    if (daySchedule?.isClosed) {
      isOpen = false;
      todaySchedule = { isClosed: true };
    } else if (daySchedule) {
      todaySchedule = {
        isClosed: false,
        open: daySchedule.open,
        close: daySchedule.close,
      };
      // Kiểm tra giờ
      const currentMinutes = localDate.getHours() * 60 + localDate.getMinutes();
      const [openH, openM] = (daySchedule.open || "00:00").split(":").map(Number);
      const [closeH, closeM] = (daySchedule.close || "23:59").split(":").map(Number);
      const openMinutes = openH * 60 + openM;
      const closeMinutes = closeH * 60 + closeM;

      if (closeMinutes < openMinutes) {
        isOpen = currentMinutes >= openMinutes || currentMinutes <= closeMinutes;
      } else {
        isOpen = currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
      }
    }
  }

  res.json({
    isOpen,
    businessHoursEnabled: bh?.enabled || false,
    todaySchedule,
    fullSchedule: bh?.enabled ? bh.schedule : null,
    gpsRequired: gps?.enabled || false,
    gpsRadius: gps?.enabled ? (gps.radiusMeters || 200) : null,
  });
});
