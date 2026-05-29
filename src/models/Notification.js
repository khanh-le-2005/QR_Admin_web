import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const notificationSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['info', 'success', 'warning', 'error'], 
    default: 'info' 
  },
  target: { 
    type: String, 
    enum: ['staff', 'kitchen', 'all'], 
    default: 'all' 
  },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  isRead: { type: Boolean, default: false }
}, globalSchemaOptions);

// Lọc thông báo nhanh theo nhà hàng và thời gian tạo giảm dần
notificationSchema.index({ restaurantId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
