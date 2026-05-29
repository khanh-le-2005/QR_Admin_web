import express from 'express';
import { getAuditLogs } from '../controllers/auditLogController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Chỉ cho phép admin của quán hoặc super_admin xem nhật ký
router.get('/', authorize(['admin', 'super_admin']), getAuditLogs);

export default router;
