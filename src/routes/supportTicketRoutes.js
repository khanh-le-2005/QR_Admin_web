import express from 'express';
import { 
  createSupportTicket, 
  getSupportTickets, 
  replyToSupportTicket, 
  updateSupportTicketStatus 
} from '../controllers/supportTicketController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Tất cả các route yêu cầu vai trò quản lý
router.use(authorize(['admin', 'super_admin']));

router.post('/', createSupportTicket);
router.get('/', getSupportTickets);
router.post('/:id/reply', replyToSupportTicket);
router.put('/:id/status', updateSupportTicketStatus);

export default router;
