import { Router } from 'express';
import {
  getMessages,
  sendMessage,
  markAsRead,
} from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// Get messages for an internship
router.get('/:internshipId', getMessages);

// Send a message with optional file attachments
router.post('/:internshipId', upload.array('files', 10), sendMessage);

// Mark message as read
router.put('/:id/read', markAsRead);

export default router;
