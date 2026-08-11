import Meeting from '../models/Meeting.js';
import Internship from '../models/Internship.js';

/**
 * @desc    Create a new meeting
 * @route   POST /api/meetings
 * @access  Private
 */
export const createMeeting = async (req, res) => {
  try {
    const { internship, title, description, date, durationMinutes, meetingLink, attendees } = req.body;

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

    const meeting = await Meeting.create({
      internship,
      organizer: req.user._id,
      attendees: attendees || [internshipDoc.mentor, internshipDoc.student],
      title,
      description,
      date,
      durationMinutes,
      meetingLink,
    });

    const populated = await Meeting.findById(meeting._id)
      .populate('organizer', 'name email role profilePicture')
      .populate('attendees', 'name email role profilePicture');

    res.status(201).json({
      success: true,
      message: 'Meeting scheduled successfully',
      data: populated,
    });
  } catch (error) {
    console.error('Create Meeting Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to schedule meeting' });
  }
};

/**
 * @desc    Get all meetings for an internship
 * @route   GET /api/meetings/internship/:internshipId
 * @access  Private
 */
export const getMeetingsByInternship = async (req, res) => {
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

    const meetings = await Meeting.find({ internship: req.params.internshipId })
      .populate('organizer', 'name email role profilePicture')
      .populate('attendees', 'name email role profilePicture')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: meetings.length,
      data: meetings,
    });
  } catch (error) {
    console.error('Get Meetings Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch meetings' });
  }
};

/**
 * @desc    Delete meeting
 * @route   DELETE /api/meetings/:id
 * @access  Private
 */
export const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    // Only organizer can delete
    if (meeting.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the organizer can cancel this meeting' });
    }

    await Meeting.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Meeting cancelled successfully' });
  } catch (error) {
    console.error('Delete Meeting Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to cancel meeting' });
  }
};
