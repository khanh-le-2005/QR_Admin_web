import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const stockImportTicketSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantityImported: { type: Number, required: true },
  pricePerUnit: { type: Number, required: true }, // Giá nhập của 1 đơn vị
  supplier: { type: String }, // Nhà cung cấp
  expiryDate: { type: Date }, // Hạn sử dụng của lô hàng này
  importedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Ai là người nhập
  notes: { type: String }
}, globalSchemaOptions);

export const StockImportTicket = mongoose.model('StockImportTicket', stockImportTicketSchema);
