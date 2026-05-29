import express from "express";
import { openShift, closeShift, getCurrentShift, getShifts } from "../controllers/shiftController.js";
import { authorize } from "../security/SecurityMiddleware.js";

const router = express.Router();

// Tất cả các route quản lý ca đều yêu cầu phải đăng nhập (staff/admin)
router.use(authorize(["admin", "staff"]));

// GET /api/shifts/current - Lấy ca hiện tại
router.get("/current", getCurrentShift);

// POST /api/shifts/open - Mở ca mới
router.post("/open", openShift);

// POST /api/shifts/close - Đóng ca hiện tại
router.post("/close", closeShift);

// GET /api/shifts - Xem lịch sử ca
router.get("/", getShifts);

export default router;
