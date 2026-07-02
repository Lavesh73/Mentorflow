import { Router } from 'express';
import { submitRecord, getRecordsByInternship } from '../controllers/recordController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

// @route   POST /api/records
// @desc    Submit a new daily record
// @access  Private (Student)
router.post('/', protect, upload.any(), submitRecord);

// @route   GET /api/records/:internshipId
// @desc    Get all daily records for an internship
// @access  Private
router.get('/:internshipId', protect, getRecordsByInternship);

export default router;
