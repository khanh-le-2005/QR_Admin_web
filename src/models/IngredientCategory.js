import mongoose from 'mongoose';
import { globalSchemaOptions } from '../utils/schemaOptions.js';

const ingredientCategorySchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  name: { type: String, required: true },
  description: { type: String }
}, globalSchemaOptions);

// Đảm bảo tên nhóm nguyên liệu là duy nhất trong phạm vi từng nhà hàng
ingredientCategorySchema.index({ restaurantId: 1, name: 1 }, { unique: true });

export const IngredientCategory = mongoose.model('IngredientCategory', ingredientCategorySchema);
