import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

// Helper: format uploaded files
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
 * @desc    Get all conversations for current user
 * @route   GET /api/chat/conversations
 * @access  Private
 */
export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'name email role profilePicture')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name' }
      })
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    console.error('Get Conversations Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch conversations' });
  }
};

/**
 * @desc    Get or Create conversation with a specific user
 * @route   POST /api/chat/conversations
 * @access  Private
 */
export const getOrCreateConversation = async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const currentUserId = req.user._id.toString();

    if (targetUserId === currentUserId) {
      return res.status(400).json({ success: false, message: 'Cannot chat with yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Role-based validation
    const currentUserRole = req.user.role;
    const targetUserRole = targetUser.role;

    if (currentUserRole === 'student' && targetUserRole === 'student') {
      return res.status(403).json({ success: false, message: 'Students cannot chat with each other' });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, targetUserId] },
    }).populate('participants', 'name email role profilePicture');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [currentUserId, targetUserId],
      });
      conversation = await Conversation.findById(conversation._id).populate('participants', 'name email role profilePicture');
    }

    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    console.error('Create Conversation Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to get/create conversation' });
  }
};

/**
 * @desc    Get messages for a conversation
 * @route   GET /api/chat/messages/:conversationId
 * @access  Private
 */
export const getMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    // Verify participant
    if (!conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'name email role profilePicture')
      .sort({ createdAt: 1 });

    // Mark as read
    const unreadMessages = messages.filter(
      (m) => !m.readBy.includes(req.user._id)
    );
    if (unreadMessages.length > 0) {
      await Message.updateMany(
        { _id: { $in: unreadMessages.map((m) => m._id) } },
        { $push: { readBy: req.user._id } }
      );
    }

    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    console.error('Get Messages Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch messages' });
  }
};

/**
 * @desc    Send a message
 * @route   POST /api/chat/messages/:conversationId
 * @access  Private
 */
export const sendMessage = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.user._id)) {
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
      conversation: conversation._id,
      sender: req.user._id,
      text: text || '',
      files,
      readBy: [req.user._id],
    });

    conversation.lastMessage = message._id;
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email role profilePicture');

    // Emit via socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(conversation._id.toString()).emit('receive_message', populatedMessage);
      // Also emit to participants to update conversation list (e.g. lastMessage)
      conversation.participants.forEach(pId => {
        io.to(pId.toString()).emit('conversation_updated', {
          conversationId: conversation._id,
          lastMessage: populatedMessage
        });
      });
    }

    res.status(201).json({ success: true, data: populatedMessage });
  } catch (error) {
    console.error('Send Message Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

/**
 * @desc    Search users to chat with
 * @route   GET /api/chat/users/search
 * @access  Private
 */
export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    const currentUserRole = req.user.role;
    
    let query = { _id: { $ne: req.user._id } };

    // Search term
    if (q) {
      query.name = { $regex: q, $options: 'i' };
    }

    // Role restrictions
    if (currentUserRole === 'student') {
      // Students can only chat with mentors and admins
      query.role = { $in: ['mentor', 'admin'] };
    }
    // Admin and Mentor can chat with anyone

    const users = await User.find(query)
      .select('name email role profilePicture')
      .limit(20);

    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Search Users Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to search users' });
  }
};
