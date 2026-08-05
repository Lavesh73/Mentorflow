import Assignment from '../models/Assignment.js';
import Internship from '../models/Internship.js';

/**
 * Helper: format uploaded files for storage
 */
const formatFiles = (files) => {
  if (!files || files.length === 0) return [];
  return files.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    mimetype: f.mimetype,
    size: f.size,
    path: `/uploads/${f.filename}`,
  }));
};

/**
 * @desc    Create a new assignment
 * @route   POST /api/assignments
 * @access  Private
 */
export const createAssignment = async (req, res) => {
  try {
    const { internship, assignedTo, title, description, dueDate } = req.body;

    // Verify internship exists
    const internshipDoc = await Internship.findById(internship);
    if (!internshipDoc) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify the user is part of this internship
    const userId = req.user._id.toString();
    if (
      internshipDoc.mentor.toString() !== userId &&
      internshipDoc.student.toString() !== userId
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized for this internship' });
    }

    const assignment = await Assignment.create({
      internship,
      createdBy: req.user._id,
      assignedTo,
      title,
      description,
      dueDate,
      files: formatFiles(req.files),
    });

    const populated = await Assignment.findById(assignment._id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      data: { assignment: populated },
    });
  } catch (error) {
    console.error('Create Assignment Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to create assignment' });
  }
};

/**
 * @desc    Get all assignments for an internship
 * @route   GET /api/assignments/internship/:internshipId
 * @access  Private
 */
export const getAssignmentsByInternship = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.internshipId);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify access
    const userId = req.user._id.toString();
    if (
      internship.mentor.toString() !== userId &&
      internship.student.toString() !== userId
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const assignments = await Assignment.find({ internship: req.params.internshipId })
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: assignments.length,
      data: { assignments },
    });
  } catch (error) {
    console.error('Get Assignments Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch assignments' });
  }
};

/**
 * @desc    Get a single assignment
 * @route   GET /api/assignments/:id
 * @access  Private
 */
export const getAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .populate('internship');

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    res.status(200).json({ success: true, data: { assignment } });
  } catch (error) {
    console.error('Get Assignment Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch assignment' });
  }
};

/**
 * @desc    Update assignment (status, details)
 * @route   PUT /api/assignments/:id
 * @access  Private
 */
export const updateAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    const { title, description, dueDate, status } = req.body;
    if (title !== undefined) assignment.title = title;
    if (description !== undefined) assignment.description = description;
    if (dueDate !== undefined) assignment.dueDate = dueDate;
    if (status !== undefined) assignment.status = status;

    // If new files are uploaded, append them
    if (req.files && req.files.length > 0) {
      assignment.files.push(...formatFiles(req.files));
    }

    await assignment.save();

    const populated = await Assignment.findById(assignment._id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Assignment updated successfully',
      data: { assignment: populated },
    });
  } catch (error) {
    console.error('Update Assignment Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update assignment' });
  }
};

/**
 * @desc    Submit work for an assignment (student submits)
 * @route   PUT /api/assignments/:id/submit
 * @access  Private (Student)
 */
export const submitAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Only the assigned student can submit
    if (assignment.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the assigned student can submit' });
    }

    // Parse location
    const { text, latitude, longitude } = req.body;
    
    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Location (latitude and longitude) is required to submit an assignment.' });
    }

    const location = {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
    };

    assignment.submission = {
      text: text || '',
      files: formatFiles(req.files),
      submittedAt: new Date(),
      location,
    };
    assignment.status = 'submitted';

    await assignment.save();

    const populated = await Assignment.findById(assignment._id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Assignment submitted successfully',
      data: { assignment: populated },
    });
  } catch (error) {
    console.error('Submit Assignment Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to submit assignment' });
  }
};

/**
 * @desc    Delete assignment
 * @route   DELETE /api/assignments/:id
 * @access  Private (Mentor)
 */
export const deleteAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Only the creator (mentor) can delete
    if (assignment.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the creator can delete this assignment' });
    }

    await Assignment.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Delete Assignment Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete assignment' });
  }
};
