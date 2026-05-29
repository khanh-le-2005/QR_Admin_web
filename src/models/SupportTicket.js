import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const supportTicketReplySchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const supportTicketSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  imageUrl: { type: String }, // hình ảnh lỗi đính kèm
  category: { type: String, enum: ['billing', 'technical', 'bug', 'other'], default: 'technical' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' }, // Chờ xử lý, Đang xử lý, Đã xong
  replies: [supportTicketReplySchema]
}, globalSchemaOptions);

export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
