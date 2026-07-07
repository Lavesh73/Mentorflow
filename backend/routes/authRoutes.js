import { Router } from 'express';
import {
  register,
  login,
  googleLogin,
  getProfile,
  registerValidation,
  loginValidation,
  getUserById,
  uploadProfilePicture,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', registerValidation, register);

// @route   POST /api/auth/login
// @desc    Login user & get token
// @access  Public
router.post('/login', loginValidation, login);

// @route   POST /api/auth/google
// @desc    Login user with Google
// @access  Public
router.post('/google', googleLogin);

// @route   GET /api/auth/profile
// @desc    Get current user's profile
// @access  Private
router.get('/profile', protect, getProfile);

// @route   PUT /api/auth/profile
// @desc    Update user profile (name, password)
// @access  Private
router.put('/profile', protect, updateProfile);

// @route   GET /api/auth/user/:id
// @desc    Get user profile by ID
// @access  Private
router.get('/user/:id', protect, getUserById);

// @route   PUT /api/auth/profile/picture
// @desc    Upload profile picture
// @access  Private
router.put('/profile/picture', protect, upload.any(), uploadProfilePicture);

export default router;
