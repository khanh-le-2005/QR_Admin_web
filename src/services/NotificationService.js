import { Notification } from '../models/Notification.js';
import { FcmToken } from '../models/FcmToken.js';
import { User } from '../models/User.js';
import { isFirebaseEnabled, admin } from '../config/firebase.js';

class NotificationService {
  async sendNotification(io, { restaurantId, title, message, type = 'info', target = 'all', orderId = null, sound = null }) {
    try {
      if (!restaurantId) {
        console.warn('[NotificationService] Bỏ qua lưu thông báo do thiếu restaurantId:', title);
        return null;
      }

      // 1. Lưu vào MongoDB (Nhật ký thông báo persistent)
      const notification = new Notification({
        restaurantId,
        title,
        message,
        type,
        target,
        orderId
      });
      await notification.save();

      // 2. Phát sự kiện WebSocket real-time
      if (io) {
        const payload = {
          _id: notification._id,
          restaurantId,
          title,
          message,
          type,
          target,
          orderId,
          sound,
          isRead: false,
          createdAt: notification.createdAt
        };

        if (target === 'staff' || target === 'all') {
          io.emit(`notification:staff:${restaurantId}`, payload);
        }
        if (target === 'kitchen' || target === 'all') {
          io.emit(`notification:kitchen:${restaurantId}`, payload);
        }
      }

      // 3. Gửi Thông Báo Đẩy FCM (Push Notifications)
      if (isFirebaseEnabled) {
        await this._sendFcmNotification({
          restaurantId,
          title,
          message,
          type,
          target,
          orderId,
          sound
        });
      }

      return notification;
    } catch (err) {
      console.error('[NotificationService] Lỗi lưu/gửi thông báo:', err.message);
      return null;
    }
  }

  // Helper xử lý truy tìm Token và đẩy FCM
  async _sendFcmNotification({ restaurantId, title, message, type, target, orderId, sound }) {
    try {
      let recipientTokens = [];

      // A. Nếu gửi cho nhân viên hoặc toàn bộ staff
      if (target === 'staff' || target === 'all') {
        const staffTokens = await FcmToken.find({ 
          restaurantId, 
          userId: { $ne: null } 
        });
        recipientTokens.push(...staffTokens.map(t => t.token));
      }

      // B. Nếu gửi cho bếp/đầu bếp
      if (target === 'kitchen') {
        const chefs = await User.find({ restaurantId, role: 'chef' }).select('_id');
        const chefIds = chefs.map(c => c._id);
        const chefTokens = await FcmToken.find({ 
          restaurantId, 
          userId: { $in: chefIds } 
        });
        recipientTokens.push(...chefTokens.map(t => t.token));
      }

      // C. Nếu gửi cho Khách hàng cụ thể (dựa theo bàn ăn / SĐT của đơn hàng)
      if (orderId) {
        const { Order } = await import('../models/Order.js');
        const order = await Order.findById(orderId);
        if (order) {
          const customerQuery = { restaurantId, $or: [] };
          if (order.customerPhone) {
            customerQuery.$or.push({ customerPhone: order.customerPhone });
          }
          if (order.tableId) {
            customerQuery.$or.push({ tableId: order.tableId });
          }
          if (customerQuery.$or.length > 0) {
            const customerTokens = await FcmToken.find(customerQuery);
            recipientTokens.push(...customerTokens.map(t => t.token));
          }
        }
      }

      // Loại bỏ các token trùng lặp
      recipientTokens = [...new Set(recipientTokens)];

      if (recipientTokens.length > 0) {
        const payload = {
          notification: {
            title,
            body: message
          },
          data: {
            orderId: orderId ? String(orderId) : '',
            type: String(type),
            click_action: 'FLUTTER_NOTIFICATION_CLICK'
          }
        };

        const response = await admin.messaging().sendEachForMulticast({
          tokens: recipientTokens,
          notification: payload.notification,
          data: payload.data
        });

        console.log(`[FCM] Đã gửi thông báo đẩy đến ${recipientTokens.length} thiết bị. Thành công: ${response.successCount}, Thất bại: ${response.failureCount}`);

        // Tự động dọn dẹp các token đã hết hạn hoặc không hợp lệ khỏi cơ sở dữ liệu
        if (response.failureCount > 0) {
          const tokensToDelete = [];
          response.responses.forEach((resp, idx) => {
            if (!resp.success && resp.error) {
              const code = resp.error.code;
              if (
                code === 'messaging/invalid-registration-token' || 
                code === 'messaging/registration-token-not-registered'
              ) {
                tokensToDelete.push(recipientTokens[idx]);
              }
            }
          });
          if (tokensToDelete.length > 0) {
            await FcmToken.deleteMany({ token: { $in: tokensToDelete } });
            console.log(`[FCM] Đã dọn dẹp ${tokensToDelete.length} token lỗi/hết hạn khỏi DB`);
          }
        }
      }
    } catch (err) {
      console.error('[FCM Error] Lỗi trong tiến trình gửi đẩy:', err.message);
    }
  }
}

export default new NotificationService();
