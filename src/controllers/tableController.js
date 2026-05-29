import TableService from '../services/TableService.js';
import { catchAsync } from "../utils/catchAsync.js";

export const getTables = catchAsync(async (req, res) => {
  const restaurantId = req.user?.restaurantId || req.query.restaurantId;
  const tables = await TableService.getTables(restaurantId);
  res.json(tables);
});

export const createTable = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const table = await TableService.createTable({ ...req.body, restaurantId });
  
  const tables = await TableService.getTables(restaurantId);
  req.io.emit("tables-updated", tables);
  res.status(201).json(table);
});

export const updateTable = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const table = await TableService.updateTable(req.params.id, req.body, restaurantId);
  
  const tables = await TableService.getTables(restaurantId);
  req.io.emit("tables-updated", tables);
  res.json(table);
});

export const deleteTable = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  await TableService.deleteTable(req.params.id, restaurantId);
  
  const tables = await TableService.getTables(restaurantId);
  req.io.emit("tables-updated", tables);
  res.json({ message: 'Table deleted' });
});

export const getTableBySlugPublic = catchAsync(async (req, res) => {
  const table = await TableService.getTableBySlug(req.params.slug);
  res.json(table);
});
