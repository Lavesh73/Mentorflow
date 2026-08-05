import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const MentorsTab = ({ mentors, loading, setActiveTab }) => {
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [mentorStudents, setMentorStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [expandedStudents, setExpandedStudents] = useState({});

  const fetchMentorStudents = async (mentorId) => {
    setStudentsLoading(true);
    try {
      const res = await api.get(`/admin/mentors/${mentorId}`);
      setSelectedMentor(res.data.data.mentor);
      setMentorStudents(res.data.data.students);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load mentor details');
    } finally {
      setStudentsLoading(false);
    }
  };

  const toggleStudentExpand = (id) => {
    setExpandedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

  if (!selectedMentor) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-slate-900 dark:text-white text-lg font-bold m-0">
            All Mentors ({mentors.length})
          </h2>
          <button
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg shadow-md transition-colors font-medium text-sm"
            onClick={() => setActiveTab('add-mentor')}
          >
            + Add Mentor
          </button>
        </div>
        {loading ? (
          <div className="empty-state">
            <p>Loading mentors...</p>
          </div>
        ) : mentors.length === 0 ? (
          <div className="empty-state">
            <div className="text-5xl mb-2">👨‍🏫</div>
            <p>No mentors found in the system.</p>
          </div>
        ) : (
          <div className="mentor-grid">
            {mentors.map((mentor) => (
              <motion.div
                key={mentor._id}
                className="mentor-card"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => fetchMentorStudents(mentor._id)}
              >
                <div className="mentor-card-header">
                  <div className="mentor-avatar">
                    {mentor.profilePicture ? (
                      <img src={`${API_BASE}${mentor.profilePicture}`} alt={mentor.name} />
                    ) : (
                      mentor.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 className="mentor-name">{mentor.name}</h3>
                    <p className="mentor-email">{mentor.email}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="mentor-student-count">
                    👥 {mentor.studentCount} Student{mentor.studentCount !== 1 ? 's' : ''}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Click to view →
                  </span>
                </div>

                {mentor.students && mentor.students.length > 0 && (
                  <div className="mentor-student-preview mt-3 flex flex-wrap gap-1.5">
                    {mentor.students.slice(0, 3).map((s, i) => (
                      <span key={i} className="mentor-student-chip">
                        {s.name}
                      </span>
                    ))}
                    {mentor.students.length > 3 && (
                      <span className="mentor-student-chip">
                        +{mentor.students.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  // MENTOR DETAIL (STUDENT REPORTS)
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <button className="admin-back-btn mb-6 hover:bg-slate-900/10 dark:hover:bg-white/10" onClick={() => setSelectedMentor(null)}>
        ← Back to Mentors
      </button>

      <div className="mentor-detail-header flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-5 rounded-2xl border border-slate-200 dark:border-white/10 mb-6 shadow-sm">
        <div className="mentor-avatar w-14 h-14">
          {selectedMentor.profilePicture ? (
            <img src={`${API_BASE}${selectedMentor.profilePicture}`} alt={selectedMentor.name} className="rounded-xl w-full h-full object-cover" />
          ) : (
            selectedMentor.name?.charAt(0).toUpperCase()
          )}
        </div>
        <div>
          <h2 className="text-slate-900 dark:text-white text-xl font-bold mb-1">
            {selectedMentor.name}'s Students
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm m-0">
            {selectedMentor.email} · {mentorStudents.length} student{mentorStudents.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {studentsLoading ? (
        <div className="empty-state">
          <p>Loading student reports...</p>
        </div>
      ) : mentorStudents.length === 0 ? (
        <div className="empty-state">
          <div className="text-5xl mb-2">📭</div>
          <p>This mentor has no assigned students.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {mentorStudents.map((item) => (
            <div key={item.internship._id} className="student-report-card bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 rounded-2xl p-5 hover:border-primary-500/30 transition-colors shadow-sm">
              <div
                className="student-report-header flex justify-between items-center cursor-pointer"
                onClick={() => toggleStudentExpand(item.internship._id)}
              >
                <div className="student-report-info flex items-center gap-3">
                  <div className="student-table-avatar w-10 h-10">
                    {item.student?.profilePicture ? (
                      <img src={`${API_BASE}${item.student.profilePicture}`} alt={item.student.name} className="rounded-lg w-full h-full object-cover" />
                    ) : (
                      item.student?.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="text-slate-900 dark:text-white text-[15px] font-semibold m-0 mb-0.5">
                      {item.student?.name}
                    </h4>
                    <p className="text-slate-500 dark:text-slate-400 text-xs m-0">
                      {item.student?.email} · {item.internship.title}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`meta-tag ${item.internship.status}`}>
                    {item.internship.status}
                  </span>
                  <motion.button
                    animate={{ rotate: expandedStudents[item.internship._id] ? 180 : 0 }}
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400"
                  >
                    ▼
                  </motion.button>
                </div>
              </div>

              <AnimatePresence>
                {expandedStudents[item.internship._id] && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="report-expand-section overflow-hidden mt-4 pt-4 border-t border-slate-100 dark:border-white/10"
                  >
                    <div className="mb-4">
                      <p className="report-section-title text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        📅 This Week's Daily Records
                      </p>
                      <div className="weekly-dots flex gap-2">
                        {item.weeklyReport.dailyStatus.map((day, i) => (
                          <div key={i} className="weekly-dot-container flex flex-col items-center gap-1">
                            <span className="weekly-dot-label text-[10px] uppercase text-slate-500 font-bold">{day.dayName}</span>
                            <div
                              className={`weekly-dot w-8 h-8 rounded-lg flex items-center justify-center text-xs transition-colors ${
                                day.isFuture
                                  ? 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-slate-400'
                                  : day.submitted
                                    ? 'bg-green-500/15 border border-green-500/30 text-green-600 dark:text-green-400'
                                    : 'bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-400'
                              }`}
                            >
                              {day.isFuture ? '·' : day.submitted ? '✓' : '✗'}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="weekly-summary flex items-center gap-3 mt-3 text-sm">
                        <span className="text-slate-600 dark:text-slate-400">Weekly Progress:</span>
                        <span
                          className={`weekly-summary-stat px-2.5 py-1 rounded-md text-xs font-semibold ${
                            item.weeklyReport.totalDays === 0
                              ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                              : item.weeklyReport.submittedCount / item.weeklyReport.totalDays >= 0.7
                                ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                                : item.weeklyReport.submittedCount / item.weeklyReport.totalDays >= 0.4
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  : 'bg-red-500/10 text-red-600 dark:text-red-400'
                          }`}
                        >
                          {item.weeklyReport.submittedCount}/{item.weeklyReport.totalDays} days
                        </span>
                        <span className="text-slate-500 dark:text-slate-500 text-xs">
                          Total all-time records: {item.totalRecords}
                        </span>
                      </div>
                    </div>

                    <div className="report-assignments pt-4 border-t border-slate-100 dark:border-white/5">
                      <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 uppercase tracking-wider">
                        📝 Assignments ({item.assignments.length})
                      </h5>
                      {item.assignments.length === 0 ? (
                        <p className="text-slate-500 text-sm">No assignments yet.</p>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {item.assignments.map((a) => (
                            <div key={a._id} className="report-assignment-item flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-900/30 rounded-lg">
                              <span className="report-assignment-title text-slate-800 dark:text-slate-200 font-medium text-sm">{a.title}</span>
                              <div className="flex items-center gap-3">
                                {a.dueDate && (
                                  <span className="text-xs text-slate-500">Due: {formatDate(a.dueDate)}</span>
                                )}
                                <span className={`meta-tag ${a.status}`}>{a.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default MentorsTab;
