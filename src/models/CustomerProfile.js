import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const customerProfileSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  phone: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  points: { type: Number, default: 0, min: 0 },
  tier: { type: String, enum: ['bronze', 'silver', 'gold', 'diamond'], default: 'bronze' },
  totalSpent: { type: Number, default: 0, min: 0 }
}, globalSchemaOptions);

customerProfileSchema.index({ restaurantId: 1, phone: 1 }, { unique: true });

export const CustomerProfile = mongoose.model('CustomerProfile', customerProfileSchema);
