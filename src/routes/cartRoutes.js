import express from 'express';
import { getCart, addToCart, updateCartItem, clearCart } from '../controllers/cartController.js';
import { jwtAuthenticationFilter } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Tất cả các route giỏ hàng đều cần đăng nhập
router.use(jwtAuthenticationFilter);

router.get('/', getCart);
router.post('/add', addToCart);
router.patch('/update', updateCartItem);
router.delete('/clear', clearCart);

export default router;
