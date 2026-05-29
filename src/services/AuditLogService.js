import { AuditLog } from '../models/AuditLog.js';

class AuditLogService {
  async logActivity(req, action, resource, resourceId, details) {
    try {
      const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
      const userAgent = req.headers['user-agent'];
      const userId = req.user?.id;
      const userName = req.user?.name || req.user?.email || 'Hệ thống / Anonymous';
      const userRole = req.user?.role;
      const restaurantId = req.user?.restaurantId;

      const log = new AuditLog({
        restaurantId,
        userId,
        userName,
        userRole,
        action,
        resource,
        resourceId: resourceId ? String(resourceId) : null,
        details,
        ipAddress,
        userAgent
      });
      await log.save();
    } catch (err) {
      console.error('[AuditLog] Lỗi ghi nhật ký hoạt động:', err.message);
    }
  }

  // Middleware tự động ghi vết thao tác thành công (status 2xx)
  auditLogger(action, resource) {
    return (req, res, next) => {
      res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const resourceId = req.params.id || req.body.id || null;
          
          // Chi tiết thay đổi (lọc bỏ mật khẩu)
          const details = { ...req.body, ...req.query };
          if (details.password) delete details.password;

          this.logActivity(req, action, resource, resourceId, details);
        }
      });
      next();
    };
  }
}

export default new AuditLogService();
