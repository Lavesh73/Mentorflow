import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  searchUsers,
} from '../controllers/chatController.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/users/search', searchUsers);
router.route('/conversations')
  .get(getConversations)
  .post(getOrCreateConversation);

router.route('/messages/:conversationId')
  .get(getMessages)
  .post(upload.array('files', 5), sendMessage);

export default router;
