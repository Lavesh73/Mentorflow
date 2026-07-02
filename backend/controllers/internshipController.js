import Internship from '../models/Internship.js';
import User from '../models/User.js';

/**
 * @desc    Create a new internship (assign student to mentor)
 * @route   POST /api/internships
 * @access  Private (Mentor)
 */
export const createInternship = async (req, res) => {
  try {
    const { student, title, description, startDate, endDate } = req.body;

    // Validate student exists and is a student
    const studentUser = await User.findById(student);
    if (!studentUser) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    if (studentUser.role !== 'student') {
      return res.status(400).json({ success: false, message: 'Selected user is not a student' });
    }

    // Check if this student already has an active internship with this mentor
    const existing = await Internship.findOne({
      student,
      mentor: req.user._id,
      status: 'active',
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This student already has an active internship with you',
      });
    }

    const internship = await Internship.create({
      student,
      mentor: req.user._id,
      title,
      description,
      startDate,
      endDate,
    });

    // Activate the student's account status
    await User.findByIdAndUpdate(student, { status: 'active' });

    const populated = await Internship.findById(internship._id)
      .populate('student', 'name email role status')
      .populate('mentor', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Internship created successfully',
      data: { internship: populated },
    });
  } catch (error) {
    console.error('Create Internship Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to create internship' });
  }
};

/**
 * @desc    Get all internships for the authenticated user (filtered by role)
 * @route   GET /api/internships
 * @access  Private
 */
export const getInternships = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'mentor') {
      filter.mentor = req.user._id;
    } else if (req.user.role === 'student') {
      filter.student = req.user._id;
    }

    const internships = await Internship.find(filter)
      .populate('student', 'name email role status')
      .populate('mentor', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: internships.length,
      data: { internships },
    });
  } catch (error) {
    console.error('Get Internships Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch internships' });
  }
};

/**
 * @desc    Get a single internship
 * @route   GET /api/internships/:id
 * @access  Private
 */
export const getInternship = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.id)
      .populate('student', 'name email role status')
      .populate('mentor', 'name email role');

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify the user is part of this internship
    const userId = req.user._id.toString();
    if (
      internship.mentor._id.toString() !== userId &&
      internship.student._id.toString() !== userId
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.status(200).json({ success: true, data: { internship } });
  } catch (error) {
    console.error('Get Internship Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch internship' });
  }
};

/**
 * @desc    Update internship (dates, title, status)
 * @route   PUT /api/internships/:id
 * @access  Private (Mentor)
 */
export const updateInternship = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.id);

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    if (internship.mentor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned mentor can update this internship' });
    }

    const { title, description, startDate, endDate, status } = req.body;
    if (title !== undefined) internship.title = title;
    if (description !== undefined) internship.description = description;
    if (startDate !== undefined) internship.startDate = startDate;
    if (endDate !== undefined) internship.endDate = endDate;
    if (status !== undefined) internship.status = status;

    await internship.save();

    const populated = await Internship.findById(internship._id)
      .populate('student', 'name email role status')
      .populate('mentor', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Internship updated successfully',
      data: { internship: populated },
    });
  } catch (error) {
    console.error('Update Internship Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update internship' });
  }
};

/**
 * @desc    Delete internship
 * @route   DELETE /api/internships/:id
 * @access  Private (Mentor)
 */
export const deleteInternship = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.id);

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    if (internship.mentor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned mentor can delete this internship' });
    }

    await Internship.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Internship deleted successfully' });
  } catch (error) {
    console.error('Delete Internship Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete internship' });
  }
};

/**
 * @desc    Get all students available for internship assignment
 * @route   GET /api/internships/students/available
 * @access  Private (Mentor)
 */
export const getAvailableStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('name email status createdAt')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: students.length,
      data: { students },
    });
  } catch (error) {
    console.error('Get Available Students Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
};
