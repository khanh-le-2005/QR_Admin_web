import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const subscriptionPaymentSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  amount: { type: Number, required: true },
  plan: { type: String, enum: ['basic', 'premium'], required: true },
  durationMonths: { type: Number, required: true },
  paymentMethod: { type: String, default: 'transfer' },
  transactionId: { type: String },
  notes: { type: String }
}, globalSchemaOptions);

export const SubscriptionPayment = mongoose.model('SubscriptionPayment', subscriptionPaymentSchema);
