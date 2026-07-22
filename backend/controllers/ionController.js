import IonForm from '../models/IonForm.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

// @desc    Create an ION form
// @route   POST /api/ion
// @access  Private/Mentor
export const createIonForm = async (req, res) => {
  try {
    const {
      studentName,
      subject,
      university,
      titleOfReport,
      duration,
      semesterYear,
      startDate,
      endDate,
    } = req.body;

    if (req.user.role !== 'mentor') {
      return res.status(403).json({ success: false, message: 'Not authorized to create ION forms' });
    }

    const ionForm = await IonForm.create({
      mentor: req.user._id,
      studentName,
      subject,
      university,
      titleOfReport,
      duration,
      semesterYear,
      startDate,
      endDate,
    });

    // Notify admins
    const admins = await User.find({ role: 'admin' });
    const notifications = admins.map((admin) => ({
      recipient: admin._id,
      sender: req.user._id,
      type: 'ion_form',
      message: `${req.user.name} has submitted a new ION Form for ${studentName}.`,
      referenceId: ionForm._id,
      referenceModel: 'IonForm',
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      
      // Emit socket event to admins
      const io = req.app.get('io');
      admins.forEach((admin) => {
        io.to(admin._id.toString()).emit('new_notification', {
          message: `${req.user.name} has submitted a new ION Form for ${studentName}.`,
          type: 'ion_form',
        });
      });
    }

    res.status(201).json({
      success: true,
      message: 'ION Form created successfully',
      data: ionForm,
    });
  } catch (error) {
    console.error('Error creating ION Form:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get ION forms
// @route   GET /api/ion
// @access  Private
export const getIonForms = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'mentor') {
      query.mentor = req.user._id;
    }

    const forms = await IonForm.find(query)
      .populate('mentor', 'name email profilePicture')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: forms,
    });
  } catch (error) {
    console.error('Error fetching ION Forms:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
