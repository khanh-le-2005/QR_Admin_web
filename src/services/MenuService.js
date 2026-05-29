import { MenuItem } from '../models/MenuItem.js';
import { NotFoundError, BadRequestError } from '../utils/AppError.js';

class MenuService {
  async getMenuItems(query = {}, restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    // Nếu có categoryId, lọc mảng theo Object Id
    const filter = { restaurantId };
    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }
    
    // Nối ngoại (populate) để lấy thêm thông tin category (tên, ảnh, slug)
    return MenuItem.find(filter).populate('categoryId', 'name slug image status').sort({ createdAt: -1 });
  }

  async getMenuItemById(id, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;
    
    const item = await MenuItem.findOne(filter).populate('categoryId', 'name slug image status');
    if (!item) throw new NotFoundError('Menu item not found');
    return item;
  }

  async createMenuItem(data, io) {
    const item = new MenuItem(data);
    await item.save();
    const populated = await item.populate('categoryId', 'name slug image status');
    if (io) {
      io.emit("menu-updated", await this.getMenuItems({}, data.restaurantId));
    }
    return populated;
  }

  async updateMenuItem(id, data, io) {
    const filter = { _id: id };
    if (data.restaurantId) filter.restaurantId = data.restaurantId;

    const item = await MenuItem.findOneAndUpdate(filter, data, { new: true }).populate('categoryId', 'name slug image status');
    if (!item) throw new NotFoundError('Menu item not found');
    if (io) {
      io.emit("menu-updated", await this.getMenuItems({}, data.restaurantId));
    }
    return item;
  }

  async deleteMenuItem(id, restaurantId, io) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;

    const item = await MenuItem.findOneAndDelete(filter);
    if (!item) throw new NotFoundError('Menu item not found');
    if (io) {
      io.emit("menu-updated", await this.getMenuItems({}, restaurantId));
    }
    return item;
  }
}

export default new MenuService();
