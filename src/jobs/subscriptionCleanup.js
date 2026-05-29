import { Restaurant } from "../models/Restaurant.js";

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // Quét mỗi 1 giờ

async function checkExpiredSubscriptions() {
  const now = new Date();
  
  // Tìm các nhà hàng có expiredAt nhỏ hơn thời điểm hiện tại và subscriptionStatus: 'active'
  const expiredRestaurants = await Restaurant.find({
    expiredAt: { $lt: now },
    subscriptionStatus: 'active'
  });

  if (expiredRestaurants.length === 0) return;

  console.log(`[SubscriptionCleanup] Phát hiện ${expiredRestaurants.length} nhà hàng hết hạn gói dịch vụ.`);

  for (const restaurant of expiredRestaurants) {
    try {
      restaurant.subscriptionStatus = 'expired';
      restaurant.status = 'inactive'; // Khóa tạm thời quán
      await restaurant.save();
      console.log(`[SubscriptionCleanup] 🔒 Đã khóa nhà hàng: ${restaurant.name} (ID: ${restaurant._id}) do hết hạn gói dịch vụ (${restaurant.expiredAt})`);
    } catch (err) {
      console.error(`[SubscriptionCleanup] ❌ Lỗi khi khóa nhà hàng ${restaurant._id}:`, err.message);
    }
  }
}

export function startSubscriptionCleanup() {
  console.log(`[SubscriptionCleanup] 🚀 Khởi động dịch vụ quét thuê bao hết hạn (chu kỳ: 1 giờ).`);

  // Chạy quét ngay lập tức khi khởi động server
  checkExpiredSubscriptions().catch(err => 
    console.error("[SubscriptionCleanup] Lỗi chạy quét lần đầu:", err.message)
  );

  // Lặp lại định kỳ mỗi 1 giờ
  setInterval(() => {
    checkExpiredSubscriptions().catch(err =>
      console.error("[SubscriptionCleanup] Lỗi chu kỳ quét:", err.message)
    );
  }, CHECK_INTERVAL_MS);
}
