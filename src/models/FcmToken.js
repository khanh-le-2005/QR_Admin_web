import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const fcmTokenSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Dành cho nhân viên, chủ quán đăng nhập
  customerPhone: { type: String, trim: true }, // Dành cho khách CRM hoặc khách đặt mang về
  tableId: { type: String }, // Dành cho khách quét QR tại bàn (vãng lai)
  token: { type: String, required: true, unique: true }, // Mã FCM Token của thiết bị
  deviceType: { type: String, enum: ['android', 'ios', 'web'], default: 'android' }
}, globalSchemaOptions);

// Đánh chỉ mục để truy vấn nhanh theo nhà hàng và đối tượng nhận tin
fcmTokenSchema.index({ restaurantId: 1, userId: 1 });
fcmTokenSchema.index({ restaurantId: 1, customerPhone: 1 });
fcmTokenSchema.index({ restaurantId: 1, tableId: 1 });

export const FcmToken = mongoose.model('FcmToken', fcmTokenSchema);
