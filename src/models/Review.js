import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const reviewSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  customerName: { type: String, default: "Khách ẩn danh" },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String },
  reply: { type: String }, // Phản hồi của chủ quán
  replyAt: { type: Date }
}, globalSchemaOptions);

export const Review = mongoose.model('Review', reviewSchema);
