import express from 'express';
import { login, register, registerRestaurant, verifyEmail, forgotPassword, resetPassword } from '../controllers/authController.js';
import { jwtAuthenticationFilter } from '../security/SecurityMiddleware.js'; // Import middleware

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.post('/register-restaurant', registerRestaurant);
router.post('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Lấy thông tin tài khoản hiện tại (Chỉ cho phép khi đã có Token)
router.get('/me', jwtAuthenticationFilter, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  res.json(req.user);
});

export default router;
