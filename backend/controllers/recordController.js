import DailyRecord from '../models/DailyRecord.js';
import Internship from '../models/Internship.js';

/**
 * @desc    Submit a new daily record
 * @route   POST /api/records
 * @access  Private (Student)
 */
export const submitRecord = async (req, res) => {
  try {
    const { internshipId, content, date, latitude, longitude } = req.body;

    if (!internshipId || !date) {
      return res.status(400).json({ success: false, message: 'Internship ID and date are required' });
    }

    const internship = await Internship.findById(internshipId);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify it's the student submitting
    if (internship.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Normalize date to start of day in UTC
    const targetDate = new Date(date);
    targetDate.setUTCHours(0, 0, 0, 0);

    // Process attachments
    let attachments = [];
    if (req.files && req.files.length > 0) {
      attachments = req.files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.originalname,
        mimetype: file.mimetype,
      }));
    }

    // Parse location
    let location = undefined;
    if (latitude && longitude) {
      location = {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
      };
    }

    // Check if record already exists for this date
    let record = await DailyRecord.findOne({
      internship: internshipId,
      student: req.user._id,
      date: targetDate,
    });

    if (record) {
      // Update existing record
      record.content = content || record.content;
      if (attachments.length > 0) {
        record.attachments = [...record.attachments, ...attachments];
      }
      if (location) {
        record.location = location;
      }
      await record.save();
    } else {
      // Create new record
      record = await DailyRecord.create({
        internship: internshipId,
        student: req.user._id,
        mentor: internship.mentor,
        date: targetDate,
        content: content || '',
        attachments,
        location,
      });
    }

    res.status(201).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Submit Record Error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit daily record' });
  }
};

/**
 * @desc    Get all daily records for an internship
 * @route   GET /api/records/:internshipId
 * @access  Private (Mentor/Student)
 */
export const getRecordsByInternship = async (req, res) => {
  try {
    const { internshipId } = req.params;

    const internship = await Internship.findById(internshipId);
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    // Verify authorization
    if (
      internship.mentor.toString() !== req.user._id.toString() &&
      internship.student.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const records = await DailyRecord.find({ internship: internshipId }).sort({ date: 1 });

    res.status(200).json({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error('Get Records Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch records' });
  }
};
