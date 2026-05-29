import express from "express";
import {
  getRestaurantSettings,
  updateBusinessHours,
  updateGpsValidation,
  updateTaxConfig,
  getRestaurantStatus,
} from "../controllers/restaurantSettingsController.js";
import { authorize } from "../security/SecurityMiddleware.js";

const router = express.Router();

// --- PUBLIC: App khách hàng kiểm tra trạng thái quán trước khi order ---
// GET /api/restaurant/status?restaurantId=xxx
router.get("/status", getRestaurantStatus);

// --- ADMIN/STAFF: Xem cấu hình ---
// GET /api/restaurant/settings
router.get("/settings", authorize(["admin", "staff"]), getRestaurantSettings);

// --- ADMIN ONLY: Cập nhật cấu hình ---
// PUT /api/restaurant/settings/hours
router.put("/settings/hours", authorize(["admin"]), updateBusinessHours);

// PUT /api/restaurant/settings/gps
router.put("/settings/gps", authorize(["admin"]), updateGpsValidation);

// PUT /api/restaurant/settings/tax
router.put("/settings/tax", authorize(["admin"]), updateTaxConfig);

export default router;
