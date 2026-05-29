import express from 'express';
import { 
  getIngredients, 
  createIngredient, 
  updateIngredient, 
  deleteIngredient, 
  importStock, 
  getImportTickets 
} from '../controllers/inventoryController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Chỉ cho phép admin, staff, chef của nhà hàng quản lý kho
router.use(authorize(['admin', 'staff', 'chef']));

router.get('/', getIngredients);
router.post('/', createIngredient);
router.put('/:id', updateIngredient);
router.delete('/:id', deleteIngredient);

router.post('/import', importStock);
router.get('/import/tickets', getImportTickets);

export default router;
