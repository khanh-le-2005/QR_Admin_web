import ComboService from '../services/ComboService.js';
import { catchAsync } from "../utils/catchAsync.js";
import { Restaurant } from '../models/Restaurant.js';

export const getCombos = catchAsync(async (req, res) => {
  let restaurantId = req.user?.restaurantId || req.query.restaurantId;

  if (!restaurantId) {
    const firstRestaurant = await Restaurant.findOne({});
    if (firstRestaurant) {
      restaurantId = firstRestaurant._id;
    } else {
      restaurantId = "6640822a1234567890abcdef"; // Default sample ID
    }
  }

  const combos = await ComboService.getCombos(restaurantId);
  res.json(combos);
});

export const getComboById = catchAsync(async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const combo = await ComboService.getComboById(req.params.id, restaurantId);
  res.json(combo);
});

export const createCombo = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const comboData = { ...req.body, restaurantId };
  const combo = await ComboService.createCombo(comboData);
  res.status(201).json(combo);
});

export const updateCombo = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const combo = await ComboService.updateCombo(req.params.id, req.body, restaurantId);
  res.json(combo);
});

export const deleteCombo = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  await ComboService.deleteCombo(req.params.id, restaurantId);
  res.json({ message: 'Combo deleted' });
});
