import { Combo } from '../models/Combo.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

class ComboService {
  async getCombos(restaurantId) {
    if (!restaurantId) throw new BadRequestError("restaurantId is required");
    return Combo.find({ restaurantId }).populate('menuItemIds');
  }

  async getComboById(id, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;
    const combo = await Combo.findOne(filter).populate('menuItemIds');
    if (!combo) throw new NotFoundError('Combo not found');
    return combo;
  }

  async createCombo(data) {
    if (!data.name || typeof data.name !== 'string') {
      throw new BadRequestError('Combo name is required');
    }
    if (!data.price || typeof data.price !== 'number') {
      throw new BadRequestError('Combo price is required and must be a number');
    }
    if (!data.restaurantId) {
      throw new BadRequestError('restaurantId is required');
    }
    const combo = new Combo(data);
    return combo.save();
  }

  async updateCombo(id, data, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;

    const combo = await Combo.findOneAndUpdate(filter, data, { new: true }).populate('menuItemIds');
    if (!combo) throw new NotFoundError('Combo not found');
    return combo;
  }

  async deleteCombo(id, restaurantId) {
    const filter = { _id: id };
    if (restaurantId) filter.restaurantId = restaurantId;

    const combo = await Combo.findOneAndDelete(filter);
    if (!combo) throw new NotFoundError('Combo not found');
    return combo;
  }
}

export default new ComboService();
