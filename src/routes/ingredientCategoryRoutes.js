import express from 'express';
import { 
  getIngredientCategories, 
  createIngredientCategory, 
  updateIngredientCategory, 
  deleteIngredientCategory 
} from '../controllers/ingredientCategoryController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Tất cả các route yêu cầu vai trò quản lý kho
router.use(authorize(['admin', 'staff', 'chef']));

router.get('/', getIngredientCategories);
router.post('/', authorize(['admin']), createIngredientCategory);
router.put('/:id', authorize(['admin']), updateIngredientCategory);
router.delete('/:id', authorize(['admin']), deleteIngredientCategory);

export default router;
