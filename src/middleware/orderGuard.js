import { Restaurant } from "../models/Restaurant.js";
import { BadRequestError, ForbiddenError } from "../utils/AppError.js";

// ============================================================
// HELPER: Tính khoảng cách Haversine giữa 2 điểm GPS (mét)
// ============================================================
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Bán kính Trái Đất (mét)
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ============================================================
// HELPER: Kiểm tra giờ hiện tại có nằm trong giờ hoạt động không
// ============================================================
function isWithinBusinessHours(businessHours) {
  if (!businessHours?.enabled) return true; // Tính năng tắt → bỏ qua

  const timezone = businessHours.timezone || "Asia/Ho_Chi_Minh";

  // Lấy giờ hiện tại theo timezone của quán
  const now = new Date();
  const localStr = now.toLocaleString("en-US", { timeZone: timezone });
  const localDate = new Date(localStr);

  const dayIndex = localDate.getDay(); // 0=Sun, 1=Mon, ...6=Sat
  const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayKey = dayKeys[dayIndex];

  const daySchedule = businessHours.schedule?.[dayKey];

  // Nếu không có lịch cho ngày này → cho qua
  if (!daySchedule) return true;

  // Ngày nghỉ
  if (daySchedule.isClosed) return false;

  const openStr = daySchedule.open || "00:00";
  const closeStr = daySchedule.close || "23:59";

  const currentMinutes = localDate.getHours() * 60 + localDate.getMinutes();
  const [openH, openM] = openStr.split(":").map(Number);
  const [closeH, closeM] = closeStr.split(":").map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  // Hỗ trợ lịch qua nửa đêm (VD: 22:00 → 02:00)
  if (closeMinutes < openMinutes) {
    return currentMinutes >= openMinutes || currentMinutes <= closeMinutes;
  }

  return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
}

// ============================================================
// HELPER: Format giờ hoạt động hôm nay để hiển thị cho khách
// ============================================================
function formatTodaySchedule(businessHours) {
  const timezone = businessHours.timezone || "Asia/Ho_Chi_Minh";
  const now = new Date();
  const localStr = now.toLocaleString("en-US", { timeZone: timezone });
  const localDate = new Date(localStr);
  const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const dayKey = dayKeys[localDate.getDay()];
  const daySchedule = businessHours.schedule?.[dayKey];

  if (!daySchedule || daySchedule.isClosed) {
    return "Hôm nay quán nghỉ";
  }
  return `${daySchedule.open} – ${daySchedule.close}`;
}

// ============================================================
// MIDDLEWARE CHÍNH: orderGuard
// Áp dụng cho: createOrder (dine_in), createKioskOrder (takeaway), checkoutCart
// KHÔNG áp dụng cho: delivery
// ============================================================
export const orderGuard = async (req, res, next) => {
  try {
    // Lấy restaurantId từ body hoặc query
    const restaurantId = req.body?.restaurantId || req.query?.restaurantId;
    if (!restaurantId) return next(); // Không có restaurantId → bỏ qua (sẽ lỗi ở layer khác)

    // Bỏ qua xác thực cho đơn delivery
    const orderType = req.body?.orderType;
    const isDelivery = orderType === "delivery";

    const restaurant = await Restaurant.findById(restaurantId).lean();
    if (!restaurant) return next(); // Không tìm thấy → để controller xử lý lỗi

    // -----------------------------------------------
    // CHECK 1: Giờ hoạt động
    // -----------------------------------------------
    if (restaurant.businessHours?.enabled) {
      const isOpen = isWithinBusinessHours(restaurant.businessHours);
      if (!isOpen) {
        const schedule = formatTodaySchedule(restaurant.businessHours);
        return res.status(403).json({
          success: false,
          code: "OUTSIDE_BUSINESS_HOURS",
          error: {
            message: `Quán hiện đang đóng cửa. Giờ mở cửa hôm nay: ${schedule}`,
            schedule,
          },
        });
      }
    }

    // -----------------------------------------------
    // CHECK 2: Xác thực GPS (chỉ áp dụng cho dine_in & takeaway)
    // -----------------------------------------------
    if (restaurant.gpsValidation?.enabled && !isDelivery) {
      const { lat, lng } = req.body;

      // Khách không gửi tọa độ lên
      if (lat == null || lng == null) {
        return res.status(400).json({
          success: false,
          code: "GPS_REQUIRED",
          error: {
            message: "Vui lòng bật GPS để đặt món tại quán.",
          },
        });
      }

      const { lat: qLat, lng: qLng, radiusMeters } = restaurant.gpsValidation;

      // Nhà hàng chưa cấu hình tọa độ → bỏ qua check
      if (qLat == null || qLng == null) {
        return next();
      }

      const distance = haversineDistance(
        parseFloat(lat),
        parseFloat(lng),
        qLat,
        qLng
      );
      const radius = radiusMeters || 200;

      if (distance > radius) {
        const distanceRounded = Math.round(distance);
        return res.status(403).json({
          success: false,
          code: "GPS_OUT_OF_RANGE",
          error: {
            message: `Bạn đang ở cách quán khoảng ${distanceRounded}m. Vui lòng đến quán để đặt món (bán kính cho phép: ${radius}m).`,
            distance: distanceRounded,
            radiusAllowed: radius,
          },
        });
      }
    }

    return next();
  } catch (err) {
    // Lỗi không mong muốn → để tiếp tục, không chặn đơn hàng
    console.error("[orderGuard] Unexpected error:", err.message);
    return next();
  }
};
