import express from "express";
import {
  getTables,
  createTable,
  updateTable,
  deleteTable,
  getTableBySlugPublic,
} from "../controllers/tableController.js";
import { authorize } from "../security/SecurityMiddleware.js";

const router = express.Router();

// Public: Khách quét QR lấy thông tin bàn (bao gồm restaurantId)
router.get("/public/:slug", getTableBySlugPublic);

// Admin/Staff: Quản lý danh sách bàn
router.get("/", authorize(["admin", "staff"]), getTables);

// FIX #6: Chỉ Admin/Staff mới được tạo/sửa/xóa bàn
router.post("/", authorize(["admin"]), createTable);
router.put("/:id", authorize(["admin", "staff"]), updateTable);
router.patch("/:id", authorize(["admin", "staff"]), updateTable);
router.delete("/:id", authorize(["admin"]), deleteTable);

export default router;
