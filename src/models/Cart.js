import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const cartItemSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  quantity: { type: Number, required: true, min: 1 },
  selectedOption: {
    name: String,
    priceExtra: Number
  },
  selectedAddons: [{
    name: String,
    priceExtra: Number
  }],
  notes: String
});

const cartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
  items: [cartItemSchema],
  updatedAt: { type: Date, default: Date.now }
}, globalSchemaOptions);

export const Cart = mongoose.model('Cart', cartSchema);
