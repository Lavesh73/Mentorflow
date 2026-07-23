import User from '../models/User.js';
import Internship from '../models/Internship.js';
import DailyRecord from '../models/DailyRecord.js';
import Assignment from '../models/Assignment.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import StudentApplication from '../models/StudentApplication.js';

/**
 * @desc    Get all mentors with their student counts
 * @route   GET /api/admin/mentors
 * @access  Private (Admin)
 */
export const getAllMentors = async (req, res) => {
  try {
    const mentors = await User.find({ role: 'mentor' })
      .select('name email status profilePicture createdAt')
      .sort({ name: 1 });

    // For each mentor, count their active internships (students)
    const mentorsWithCounts = await Promise.all(
      mentors.map(async (mentor) => {
        const internships = await Internship.find({ mentor: mentor._id })
          .populate('student', 'name email');

        return {
          ...mentor.toJSON(),
          studentCount: internships.length,
          students: internships.map((i) => ({
            name: i.student?.name,
            email: i.student?.email,
          })),
        };
      })
    );

    res.status(200).json({
      success: true,
      count: mentorsWithCounts.length,
      data: { mentors: mentorsWithCounts },
    });
  } catch (error) {
    console.error('Get All Mentors Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch mentors' });
  }
};

/**
 * @desc    Create a new mentor
 * @route   POST /api/admin/mentors
 * @access  Private (Admin)
 */
export const createMentor = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already exists' });
    }

    const mentor = await User.create({
      name,
      email,
      password,
      role: 'mentor',
      status: 'active'
    });

    res.status(201).json({
      success: true,
      message: 'Mentor created successfully',
      data: {
        mentor: {
          _id: mentor._id,
          name: mentor.name,
          email: mentor.email,
          role: mentor.role
        }
      }
    });
  } catch (error) {
    console.error('Create Mentor Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to create mentor' });
  }
};

/**
 * @desc    Get all students for a specific mentor, including report submission status
 * @route   GET /api/admin/mentors/:mentorId
 * @access  Private (Admin)
 */
export const getMentorStudents = async (req, res) => {
  try {
    const { mentorId } = req.params;

    // Verify mentor exists
    const mentor = await User.findById(mentorId);
    if (!mentor || mentor.role !== 'mentor') {
      return res.status(404).json({ success: false, message: 'Mentor not found' });
    }

    // Get all internships for this mentor
    const internships = await Internship.find({ mentor: mentorId })
      .populate('student', 'name email status profilePicture createdAt')
      .populate('mentor', 'name email')
      .sort({ createdAt: -1 });

    // Calculate the current week boundaries (Monday to Sunday)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + mondayOffset);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // For each internship/student, get report data
    const studentsWithReports = await Promise.all(
      internships.map(async (internship) => {
        // Get daily records for this week
        const weeklyRecords = await DailyRecord.find({
          internship: internship._id,
          student: internship.student._id,
          date: { $gte: weekStart, $lte: weekEnd },
        }).sort({ date: 1 });

        // Get all daily records (total count)
        const totalRecords = await DailyRecord.countDocuments({
          internship: internship._id,
          student: internship.student._id,
        });

        // Build daily status for the current week (Mon–Sun)
        const dailyStatus = [];
        for (let i = 0; i < 7; i++) {
          const day = new Date(weekStart);
          day.setDate(weekStart.getDate() + i);
          day.setHours(0, 0, 0, 0);

          const hasRecord = weeklyRecords.some((r) => {
            const recDate = new Date(r.date);
            recDate.setHours(0, 0, 0, 0);
            return recDate.getTime() === day.getTime();
          });

          const isFuture = day > now;

          dailyStatus.push({
            date: day.toISOString(),
            dayName: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
            submitted: hasRecord,
            isFuture,
          });
        }

        // Get assignments for this internship
        const assignments = await Assignment.find({ internship: internship._id })
          .select('title status dueDate submission.submittedAt createdAt')
          .sort({ createdAt: -1 });

        return {
          internship: {
            _id: internship._id,
            title: internship.title,
            description: internship.description,
            startDate: internship.startDate,
            endDate: internship.endDate,
            status: internship.status,
            durationDays: internship.durationDays,
          },
          student: internship.student,
          weeklyReport: {
            weekStart: weekStart.toISOString(),
            weekEnd: weekEnd.toISOString(),
            submittedCount: weeklyRecords.length,
            totalDays: dailyStatus.filter((d) => !d.isFuture).length,
            dailyStatus,
          },
          totalRecords,
          assignments: assignments.map((a) => ({
            _id: a._id,
            title: a.title,
            status: a.status,
            dueDate: a.dueDate,
            submittedAt: a.submission?.submittedAt || null,
          })),
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        mentor: {
          _id: mentor._id,
          name: mentor.name,
          email: mentor.email,
          profilePicture: mentor.profilePicture,
        },
        students: studentsWithReports,
      },
    });
  } catch (error) {
    console.error('Get Mentor Students Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch mentor students' });
  }
};

/**
 * @desc    Get all students with their mentor information, supports sorting
 * @route   GET /api/admin/students?sort=latest|alpha|alpha-desc
 * @access  Private (Admin)
 */
export const getAllStudents = async (req, res) => {
  try {
    const { sort } = req.query;

    let sortOption = { createdAt: -1 }; // default: latest first
    if (sort === 'alpha') {
      sortOption = { name: 1 };
    } else if (sort === 'alpha-desc') {
      sortOption = { name: -1 };
    }

    const students = await User.find({ role: 'student' })
      .select('name email status profilePicture createdAt')
      .sort(sortOption);

    // For each student, find their mentor(s) via Internship
    const studentsWithMentors = await Promise.all(
      students.map(async (student) => {
        const internships = await Internship.find({ student: student._id })
          .populate('mentor', 'name email')
          .select('mentor title status startDate endDate');

        return {
          ...student.toJSON(),
          mentors: internships.map((i) => ({
            mentorName: i.mentor?.name || 'Unknown',
            mentorEmail: i.mentor?.email || '',
            internshipTitle: i.title,
            internshipStatus: i.status,
            startDate: i.startDate,
            endDate: i.endDate,
          })),
        };
      })
    );

    res.status(200).json({
      success: true,
      count: studentsWithMentors.length,
      data: { students: studentsWithMentors },
    });
  } catch (error) {
    console.error('Get All Students Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
};

/**
 * @desc    Remove a student and cascade delete all related data
 * @route   DELETE /api/admin/students/:studentId
 * @access  Private (Admin)
 */
export const removeStudent = async (req, res) => {
  try {
    const { studentId } = req.params;

    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    if (student.role !== 'student') {
      return res.status(400).json({ success: false, message: 'User is not a student' });
    }

    // Get all internship IDs for this student (needed for cascading deletes)
    const internships = await Internship.find({ student: studentId });
    const internshipIds = internships.map((i) => i._id);

    // Cascade delete all related data
    await Promise.all([
      DailyRecord.deleteMany({ student: studentId }),
      Assignment.deleteMany({
        $or: [
          { assignedTo: studentId },
          { internship: { $in: internshipIds } },
        ],
      }),
      Message.deleteMany({
        $or: [
          { sender: studentId },
          { recipient: studentId },
          { internship: { $in: internshipIds } },
        ],
      }),
      Notification.deleteMany({
        $or: [
          { recipient: studentId },
          { sender: studentId },
        ],
      }),
      Internship.deleteMany({ student: studentId }),
    ]);

    // Finally delete the student user
    await User.findByIdAndDelete(studentId);

    res.status(200).json({
      success: true,
      message: `Student "${student.name}" and all related data have been removed`,
    });
  } catch (error) {
    console.error('Remove Student Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to remove student' });
  }
};

/**
 * @desc    Get all student applications
 * @route   GET /api/admin/applications
 * @access  Private (Admin)
 */
export const getApplications = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;

    const applications = await StudentApplication.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    console.error('Get Applications Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch applications' });
  }
};

/**
 * @desc    Approve or reject a student application
 * @route   PUT /api/admin/applications/:id/status
 * @access  Private (Admin)
 */
export const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const application = await StudentApplication.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Application is already ${application.status}` });
    }

    application.status = status;
    await application.save();

    let message = `Application ${status}`;
    
    // If approved, create the user
    if (status === 'approved') {
      // Check if user already exists
      const existingUser = await User.findOne({ email: application.email });
      if (!existingUser) {
        // Create user from application data
        await User.create({
          name: application.name,
          email: application.email,
          password: application.password, // Pre-hashed, handled safely by User model hook
          role: 'student',
          status: 'active'
        });
        
        message = 'Application approved and user account created';
      } else {
        message = 'Application approved (User account already existed)';
      }
    }

    res.status(200).json({
      success: true,
      message,
      data: application,
    });
  } catch (error) {
    console.error('Update Application Status Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update application status' });
  }
};

/**
 * @desc    Get platform analytics for admin dashboard
 * @route   GET /api/admin/analytics
 * @access  Private (Admin)
 */
export const getAdminAnalytics = async (req, res) => {
  try {
    // 1. Internships Stats
    const activeInternships = await Internship.countDocuments({ status: 'active' });
    const completedInternships = await Internship.countDocuments({ status: 'completed' });
    const totalInternships = activeInternships + completedInternships;

    // 2. Application Conversion Rates
    const pendingApps = await StudentApplication.countDocuments({ status: 'pending' });
    const approvedApps = await StudentApplication.countDocuments({ status: 'approved' });
    const rejectedApps = await StudentApplication.countDocuments({ status: 'rejected' });
    
    // 3. User & Engagement Stats
    const totalMentors = await User.countDocuments({ role: 'mentor' });
    const totalStudents = await User.countDocuments({ role: 'student' });
    
    const totalDailyRecords = await DailyRecord.countDocuments();
    const totalAssignments = await Assignment.countDocuments();
    const submittedAssignments = await Assignment.countDocuments({ status: { $in: ['submitted', 'reviewed'] } });

    res.status(200).json({
      success: true,
      data: {
        internships: {
          active: activeInternships,
          completed: completedInternships,
          total: totalInternships
        },
        applications: [
          { name: 'Approved', value: approvedApps },
          { name: 'Pending', value: pendingApps },
          { name: 'Rejected', value: rejectedApps }
        ],
        users: {
          mentors: totalMentors,
          students: totalStudents
        },
        engagement: [
          { name: 'Daily Records', value: totalDailyRecords },
          { name: 'Assignments Assigned', value: totalAssignments },
          { name: 'Assignments Submitted', value: submittedAssignments }
        ]
      }
    });

  } catch (error) {
    console.error('Get Admin Analytics Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics data' });
  }
};

