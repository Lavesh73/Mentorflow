import Message from '../models/Message.js';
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
 * @desc    Get all messages for an internship
 * @route   GET /api/messages/:internshipId
 * @access  Private
 */
export const getMessages = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.internshipId);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify the user is part of this internship
    const userId = req.user._id.toString();
    if (
      internship.mentor.toString() !== userId &&
      internship.student.toString() !== userId
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const total = await Message.countDocuments({ internship: req.params.internshipId });

    const messages = await Message.find({ internship: req.params.internshipId })
      .populate('sender', 'name email role')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: messages.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: { messages },
    });
  } catch (error) {
    console.error('Get Messages Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch messages' });
  }
};

/**
 * @desc    Send a message in an internship chat
 * @route   POST /api/messages/:internshipId
 * @access  Private
 */
export const sendMessage = async (req, res) => {
  try {
    const internship = await Internship.findById(req.params.internshipId);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify the user is part of this internship
    const userId = req.user._id.toString();
    if (
      internship.mentor.toString() !== userId &&
      internship.student.toString() !== userId
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { text } = req.body;
    const files = formatFiles(req.files);

    if (!text && files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message must contain text or at least one file',
      });
    }

    const message = await Message.create({
      internship: req.params.internshipId,
      sender: req.user._id,
      text: text || '',
      files,
      readBy: [req.user._id], // Sender has read their own message
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email role');

    res.status(201).json({
      success: true,
      data: { message: populated },
    });
  } catch (error) {
    console.error('Send Message Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

/**
 * @desc    Mark a message as read
 * @route   PUT /api/messages/:id/read
 * @access  Private
 */
export const markAsRead = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    // Add user to readBy if not already there
    if (!message.readBy.includes(req.user._id)) {
      message.readBy.push(req.user._id);
      await message.save();
    }

    res.status(200).json({ success: true, message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark Read Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
};
