import { Router } from 'express';
import {
  getAllMentors,
  createMentor,
  getMentorStudents,
  getAllStudents,
  removeStudent,
  getApplications,
  updateApplicationStatus,
  getAdminAnalytics,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// All admin routes require authentication + admin role
router.use(protect);
router.use(authorize('admin'));

// @route   GET /api/admin/mentors
// @desc    Get all mentors with student counts
// @access  Private (Admin)
router.get('/mentors', getAllMentors);

// @route   POST /api/admin/mentors
// @desc    Create a new mentor
// @access  Private (Admin)
router.post('/mentors', createMentor);

// @route   GET /api/admin/mentors/:mentorId
// @desc    Get a mentor's students with report status
// @access  Private (Admin)
router.get('/mentors/:mentorId', getMentorStudents);

// @route   GET /api/admin/students?sort=latest|alpha|alpha-desc
// @desc    Get all students with mentor info
// @access  Private (Admin)
router.get('/students', getAllStudents);

// @route   DELETE /api/admin/students/:studentId
// @desc    Remove a student and cascade delete related data
// @access  Private (Admin)
router.delete('/students/:studentId', removeStudent);

// @route   GET /api/admin/applications
// @desc    Get all student applications
// @access  Private (Admin)
router.get('/applications', getApplications);

// @route   PUT /api/admin/applications/:id/status
// @desc    Approve or reject a student application
// @access  Private (Admin)
router.put('/applications/:id/status', updateApplicationStatus);

// @route   GET /api/admin/analytics
// @desc    Get platform analytics for admin dashboard
// @access  Private (Admin)
router.get('/analytics', getAdminAnalytics);

export default router;
