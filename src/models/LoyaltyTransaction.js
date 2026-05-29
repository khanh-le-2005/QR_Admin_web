import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const loyaltyTransactionSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  type: { type: String, enum: ['earn', 'redeem'], required: true },
  points: { type: Number, required: true },
  notes: { type: String }
}, globalSchemaOptions);

export const LoyaltyTransaction = mongoose.model('LoyaltyTransaction', loyaltyTransactionSchema);
