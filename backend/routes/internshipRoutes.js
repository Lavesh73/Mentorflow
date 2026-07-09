import { Router } from 'express';
import {
  createInternship,
  getInternships,
  getInternship,
  updateInternship,
  deleteInternship,
  getAvailableStudents,
  getStudentAnalytics,
} from '../controllers/internshipController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// GET available students (must be before /:id to avoid conflict)
router.get('/students/available', authorize('mentor', 'admin'), getAvailableStudents);

// CRUD
router.post('/', authorize('mentor', 'admin'), createInternship);
router.get('/', getInternships);
router.get('/:id', getInternship);
router.get('/:id/analytics', getStudentAnalytics);
router.put('/:id', authorize('mentor', 'admin'), updateInternship);
router.delete('/:id', authorize('mentor', 'admin'), deleteInternship);

export default router;
