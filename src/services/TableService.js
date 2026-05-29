import { Table } from '../models/Table.js';
import mongoose from 'mongoose';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

const slugify = (value) => {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
};

class TableService {
  async getTables(restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    return Table.find({ restaurantId });
  }

  async createTable(data) {
    if (!data.name || typeof data.name !== 'string') {
      throw new BadRequestError('Table name is required');
    }
    const slug = slugify(data.name);
    
    // Kiểm tra slug trùng TRONG CÙNG 1 NHÀ HÀNG
    if (await Table.findOne({ slug, restaurantId: data.restaurantId })) {
      throw new BadRequestError('Tên bàn này đã tồn tại trong nhà hàng của bạn');
    }

    return new Table({ ...data, slug }).save();
  }

  async updateTable(id, data, restaurantId) {
    const update = { ...data };
    if (typeof data.name === 'string') {
      const slug = slugify(data.name);
      if (!slug) throw new BadRequestError('Table name is required');
      
      const existing = await Table.findOne({ slug, restaurantId });
      if (existing && String(existing._id) !== String(id)) {
        throw new BadRequestError('Tên bàn này đã tồn tại');
      }
      update.slug = slug;
    }

    const table = await Table.findOneAndUpdate({ _id: id, restaurantId }, update, { new: true });
    if (!table) throw new NotFoundError('Table not found');
    return table;
  }

  async deleteTable(id, restaurantId) {
    const table = await Table.findOneAndDelete({ _id: id, restaurantId });
    if (!table) throw new NotFoundError('Table not found');
    return table;
  }

  async getTableBySlug(slug) {
    // Tìm bàn theo slug trên TOÀN HỆ THỐNG để lấy thông tin restaurantId
    const table = await Table.findOne({ slug });
    if (!table) throw new NotFoundError('Table not found');
    return table;
  }
}

export default new TableService();
