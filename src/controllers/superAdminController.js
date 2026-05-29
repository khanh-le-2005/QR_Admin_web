import { Restaurant } from '../models/Restaurant.js';
import { Order } from '../models/Order.js';
import { SubscriptionPayment } from '../models/SubscriptionPayment.js';
import { User } from '../models/User.js';
import emailService from '../services/emailService.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

// Lấy danh sách toàn bộ các nhà hàng
export const getRestaurants = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.subscriptionPlan) {
    filter.subscriptionPlan = req.query.subscriptionPlan;
  }

  const restaurants = await Restaurant.find(filter).sort({ createdAt: -1 });

  // Bổ sung thông tin email/sđt của chủ quán từ User nếu trên Restaurant bị trống
  const enrichedRestaurants = await Promise.all(
    restaurants.map(async (rest) => {
      const restObj = rest.toObject();
      if (!restObj.email || !restObj.phone) {
        const owner = await User.findOne({ restaurantId: rest._id, role: 'admin' });
        if (owner) {
          if (!restObj.email) restObj.email = owner.email;
          if (!restObj.phone) restObj.phone = owner.phone || owner.phoneNumber || '';
        }
      }
      return restObj;
    })
  );

  res.json({ success: true, data: enrichedRestaurants });
});

// Phê duyệt nhà hàng đăng ký mới
export const approveRestaurant = catchAsync(async (req, res) => {
  const { id } = req.params;

  const restaurant = await Restaurant.findById(id);
  if (!restaurant) {
    throw new NotFoundError('Không tìm thấy nhà hàng');
  }

  restaurant.status = 'active';
  await restaurant.save();

  // Gửi email thông báo phê duyệt
  if (restaurant.email) {
    await emailService.sendApprovalEmail(restaurant.email, restaurant.name);
  }

  res.json({ success: true, message: 'Phê duyệt nhà hàng thành công', data: restaurant });
});

// Khóa/Tạm dừng hoạt động nhà hàng
export const suspendRestaurant = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const restaurant = await Restaurant.findById(id);
  if (!restaurant) {
    throw new NotFoundError('Không tìm thấy nhà hàng');
  }

  restaurant.status = 'inactive';
  await restaurant.save();

  // Gửi email thông báo khóa nhà hàng kèm lý do
  if (restaurant.email) {
    await emailService.sendSuspensionEmail(restaurant.email, restaurant.name, reason);
  }

  res.json({ success: true, message: 'Đã khóa nhà hàng thành công', data: restaurant });
});

// Gia hạn hoặc nâng cấp gói dịch vụ (SaaS Subscription)
export const renewSubscription = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { plan, durationMonths, amount, paymentMethod, transactionId, notes } = req.body;

  if (!plan || !durationMonths || amount === undefined) {
    throw new BadRequestError('Vui lòng cung cấp đầy đủ thông tin: gói cước, số tháng gia hạn và số tiền');
  }

  if (!['basic', 'premium'].includes(plan)) {
    throw new BadRequestError('Gói cước không hợp lệ. Vui lòng chọn basic hoặc premium');
  }

  const restaurant = await Restaurant.findById(id);
  if (!restaurant) {
    throw new NotFoundError('Không tìm thấy nhà hàng');
  }

  // Tính toán thời điểm hết hạn mới
  const start = (restaurant.expiredAt && restaurant.expiredAt > new Date()) ? restaurant.expiredAt : new Date();
  const newExpiredAt = new Date(start);
  newExpiredAt.setMonth(newExpiredAt.getMonth() + Number(durationMonths));

  // Cập nhật thông tin gói cước
  restaurant.subscriptionPlan = plan;
  restaurant.subscriptionStatus = 'active';
  restaurant.expiredAt = newExpiredAt;
  
  // Tự động mở khóa nhà hàng nếu đang bị khóa do hết hạn
  if (restaurant.status === 'inactive') {
    restaurant.status = 'active';
  }
  
  await restaurant.save();

  // Lưu lịch sử thanh toán gia hạn
  const payment = new SubscriptionPayment({
    restaurantId: restaurant._id,
    amount,
    plan,
    durationMonths,
    paymentMethod: paymentMethod || 'transfer',
    transactionId,
    notes
  });
  await payment.save();

  res.json({ 
    success: true, 
    message: 'Gia hạn gói cước nhà hàng thành công', 
    data: {
      restaurant,
      payment
    }
  });
});

// Xem thống kê tổng thể toàn sàn (Super Admin Stats)
export const getGlobalStats = catchAsync(async (req, res) => {
  const activeCount = await Restaurant.countDocuments({ status: 'active' });
  const pendingCount = await Restaurant.countDocuments({ status: 'pending' });
  const inactiveCount = await Restaurant.countDocuments({ status: 'inactive' });

  const totalOrders = await Order.countDocuments({});

  const orderRevenueResult = await Order.aggregate([
    { $match: { paymentStatus: 'paid' } },
    { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
  ]);
  const totalOrderRevenue = orderRevenueResult.length > 0 ? orderRevenueResult[0].totalRevenue : 0;

  const saasRevenueResult = await SubscriptionPayment.aggregate([
    { $group: { _id: null, totalSaas: { $sum: '$amount' } } }
  ]);
  const totalSaasRevenue = saasRevenueResult.length > 0 ? saasRevenueResult[0].totalSaas : 0;

  res.json({
    success: true,
    data: {
      restaurants: {
        active: activeCount,
        pending: pendingCount,
        inactive: inactiveCount,
        total: activeCount + pendingCount + inactiveCount
      },
      orders: {
        totalCount: totalOrders,
        totalRevenue: totalOrderRevenue
      },
      saasRevenue: totalSaasRevenue
    }
  });
});

// Lấy danh sách lịch sử đóng phí/gia hạn
export const getSubscriptionPayments = catchAsync(async (req, res) => {
  const payments = await SubscriptionPayment.find({})
    .populate('restaurantId', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: payments });
});
