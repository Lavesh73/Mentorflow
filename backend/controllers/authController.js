import { validationResult, body } from 'express-validator';
import User from '../models/User.js';
import Internship from '../models/Internship.js';
import Notification from '../models/Notification.js';
import StudentApplication from '../models/StudentApplication.js';
import generateToken from '../utils/generateToken.js';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Validation rules for registration
 */
export const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
];

/**
 * Validation rules for login
 */
export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email or username is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    const { name, email, password, role, adminKey, location, ...proformaFields } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    if (role === 'student') {
      // Check if application already exists
      const existingApplication = await StudentApplication.findOne({ email, status: 'pending' });
      if (existingApplication) {
        return res.status(409).json({
          success: false,
          message: 'An application with this email is already pending approval',
        });
      }

      // Create student application
      const application = await StudentApplication.create({
        name,
        email,
        password,
        location,
        ...proformaFields
      });

      // Notify all admins
      const admins = await User.find({ role: 'admin' });
      const notifications = admins.map(admin => ({
        recipient: admin._id,
        type: 'student_application',
        message: `New student application received from ${name}`,
        referenceId: application._id,
        referenceModel: 'StudentApplication'
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }

      return res.status(201).json({
        success: true,
        message: 'Application submitted successfully. Please wait for admin approval.',
        data: null
      });
    }

    // Determine role — admin requires secret key
    let userRole = 'mentor'; // changed default to mentor, student is handled above
    const allowedRoles = ['mentor'];
    if (role === 'admin') {
      const adminSecret = process.env.ADMIN_SECRET_KEY;
      if (!adminKey || adminKey !== adminSecret) {
        return res.status(403).json({
          success: false,
          message: 'Invalid admin secret key',
        });
      }
      userRole = 'admin';
    } else if (allowedRoles.includes(role)) {
      userRole = role;
    }

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
    });

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Register Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to create account',
      error: error.message
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    const { email, password } = req.body;

    // Find user by email OR name (username)
    const user = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { name: email }],
    }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to login',
    });
  }
};

/**
 * @desc    Login with Google
 * @route   POST /api/auth/google
 * @access  Public
 */
export const googleLogin = async (req, res) => {
  try {
    const { access_token } = req.body;
    if (!access_token) {
      return res.status(400).json({ success: false, message: 'Google access token is required' });
    }

    // Fetch user info from Google using the access token
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    
    if (!userInfoResponse.ok) {
      throw new Error('Failed to fetch user info from Google');
    }

    const payload = await userInfoResponse.json();
    const { email, name, picture } = payload;

    // Check if user exists
    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create a new user automatically with role 'student'
      user = await User.create({
        name,
        email: email.toLowerCase(),
        role: 'student',
        authProvider: 'google',
        profilePicture: picture,
      });
    }

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Google Login Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to login with Google',
      error: error.message
    });
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    console.error('Get Profile Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to fetch profile',
    });
  }
};

/**
 * @desc    Get user profile by ID
 * @route   GET /api/auth/user/:id
 * @access  Private
 */
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          profilePicture: user.profilePicture,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Get User By ID Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to fetch user profile',
    });
  }
};

/**
 * @desc    Upload profile picture
 * @route   PUT /api/auth/profile/picture
 * @access  Private
 */
export const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file',
      });
    }

    const file = req.files[0];
    const imagePath = `/uploads/${file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePicture: imagePath },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile picture updated',
      data: {
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error('Upload Profile Picture Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to upload profile picture',
    });
  }
};

/**
 * @desc    Update user profile (name, password)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, email, currentPassword, newPassword } = req.body;
    let nameChanged = false;
    let passwordChanged = false;
    const oldName = user.name;

    // Check current password if updating password
    if (newPassword) {
      if (user.authProvider === 'google' && !user.password) {
        // User logged in via Google and hasn't set a password yet, allow setting without current
        user.password = newPassword;
        passwordChanged = true;
      } else {
        if (!currentPassword) {
          return res.status(400).json({ success: false, message: 'Please provide current password to set a new password' });
        }
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
          return res.status(401).json({ success: false, message: 'Invalid current password' });
        }
        user.password = newPassword;
        passwordChanged = true;
      }
    }

    // Update name/email
    if (name && name !== user.name) {
      user.name = name;
      nameChanged = true;
    }
    if (email && email !== user.email) {
      user.email = email;
    }

    await user.save();

    // If student changed name/password, notify their mentor
    if (user.role === 'student' && (nameChanged || passwordChanged)) {
      const internships = await Internship.find({ student: user._id });
      for (const internship of internships) {
        if (internship.mentor) {
          let message = `Student ${oldName} updated their profile.`;
          if (nameChanged && passwordChanged) {
            message = `Student ${oldName} changed their username to ${name} and updated their password.`;
          } else if (nameChanged) {
            message = `Student ${oldName} changed their username to ${name}.`;
          } else if (passwordChanged) {
            message = `Student ${user.name} changed their password.`;
          }

          await Notification.create({
            recipient: internship.mentor,
            sender: user._id,
            type: 'profile_update',
            message,
          });
        }
      }
    } else if (user.role === 'mentor' && (nameChanged || passwordChanged)) {
      // If mentor changed name/password, notify admins
      const admins = await User.find({ role: 'admin' });
      let message = `Mentor ${oldName} updated their profile.`;
      if (nameChanged && passwordChanged) {
        message = `Mentor ${oldName} changed their username to ${name} and updated their password.`;
      } else if (nameChanged) {
        message = `Mentor ${oldName} changed their username to ${name}.`;
      } else if (passwordChanged) {
        message = `Mentor ${user.name} changed their password.`;
      }

      const notifications = admins.map(admin => ({
        recipient: admin._id,
        sender: user._id,
        type: 'profile_update',
        message,
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Server error — unable to update profile',
    });
  }
};
