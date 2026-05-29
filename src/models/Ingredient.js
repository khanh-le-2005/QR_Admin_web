import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const ingredientSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  name: { type: String, required: true },
  category: { type: String, required: true }, // Thịt/Cá, Rau củ, Đồ khô, Đồ uống...
  quantity: { type: Number, default: 0 }, // Số lượng hiện tại trong kho
  unit: { type: String, required: true }, // Đơn vị: kg, lít, cái...
  minStockAlert: { type: Number, default: 5 }, // Hạn mức tối thiểu để hệ thống cảnh báo "Sắp hết"
}, globalSchemaOptions);

export const Ingredient = mongoose.model('Ingredient', ingredientSchema);
