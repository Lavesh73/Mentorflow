import { Router } from 'express';
import {
  createMeeting,
  getMeetingsByInternship,
  deleteMeeting,
} from '../controllers/meetingController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// Create meeting
router.post('/', createMeeting);

// Get meetings by internship
router.get('/internship/:internshipId', getMeetingsByInternship);

// Delete meeting
router.delete('/:id', deleteMeeting);

export default router;
