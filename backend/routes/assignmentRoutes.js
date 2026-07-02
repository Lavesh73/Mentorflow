import { Router } from 'express';
import {
  createAssignment,
  getAssignmentsByInternship,
  getAssignment,
  updateAssignment,
  submitAssignment,
  deleteAssignment,
} from '../controllers/assignmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// Create assignment with file uploads
router.post('/', upload.array('files', 10), createAssignment);

// Get assignments by internship
router.get('/internship/:internshipId', getAssignmentsByInternship);

// Get single assignment
router.get('/:id', getAssignment);

// Update assignment with optional file uploads
router.put('/:id', upload.array('files', 10), updateAssignment);

// Submit assignment (student) with file uploads
router.put('/:id/submit', upload.array('files', 10), submitAssignment);

// Delete assignment
router.delete('/:id', deleteAssignment);

export default router;
