import { Category } from '../models/Category.js';
import { NotFoundError, BadRequestError } from '../utils/AppError.js';

class CategoryService {
  async getCategories(restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    return Category.find({ restaurantId }).sort({ displayOrder: 1, createdAt: -1 });
  }

  async getCategoryById(id, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;

    const category = await Category.findOne(filter);
    if (!category) throw new NotFoundError('Danh mục không tồn tại');
    return category;
  }

  async createCategory(data, io) {
    if (!data.name) throw new BadRequestError('Category name is required');
    const existing = await Category.findOne({ name: data.name, restaurantId: data.restaurantId });
    if (existing) throw new BadRequestError('Tên danh mục đã tồn tại trong nhà hàng của bạn');

    const category = new Category(data);
    await category.save();
    
    if (io) {
      io.emit("categories-updated", await this.getCategories(data.restaurantId));
    }
    return category;
  }

  async updateCategory(id, data, io) {
    const filter = { _id: id };
    if (data.restaurantId) filter.restaurantId = data.restaurantId;

    const category = await Category.findOneAndUpdate(filter, data, { new: true });
    if (!category) throw new NotFoundError('Danh mục không tồn tại');
    if (io) {
      io.emit("categories-updated", await this.getCategories(data.restaurantId));
    }
    return category;
  }

  async deleteCategory(id, restaurantId, io) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;

    const category = await Category.findOneAndDelete(filter);
    if (!category) throw new NotFoundError('Danh mục không tồn tại');
    if (io) {
      io.emit("categories-updated", await this.getCategories(restaurantId));
    }
    return category;
  }
}

export default new CategoryService();
