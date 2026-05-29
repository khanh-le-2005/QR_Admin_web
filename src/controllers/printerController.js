import PrinterService from '../services/PrinterService.js';
import { catchAsync } from '../utils/catchAsync.js';
import AuditLogService from '../services/AuditLogService.js';

export const getReceipt = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { orderId } = req.params;
  const format = req.query.format || 'text'; // 'text' hoặc 'escpos'

  if (format === 'escpos') {
    const escposBuffer = await PrinterService.generateEscPosBuffer(orderId, restaurantId);
    
    // Ghi nhật ký hoạt động
    await AuditLogService.logActivity(req, 'PRINT_RECEIPT_ESCPOS', 'Order', orderId, { format: 'escpos' });

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="receipt_${orderId}.bin"`);
    return res.send(escposBuffer);
  }

  // Mặc định trả về text để hiển thị/preview
  const textReceipt = await PrinterService.generateTextReceipt(orderId, restaurantId);
  
  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'PRINT_RECEIPT_TEXT', 'Order', orderId, { format: 'text' });

  res.json({ success: true, data: textReceipt });
});
