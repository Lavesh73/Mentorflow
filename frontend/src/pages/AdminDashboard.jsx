import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import NotificationsTab from '../components/NotificationsTab';
import './dashboard.css';
import './admin.css';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('mentors');
  const [unreadCount, setUnreadCount] = useState(0);

  // Data
  const [mentors, setMentors] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [mentorStudents, setMentorStudents] = useState([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [sortBy, setSortBy] = useState('latest');
  const [expandedStudents, setExpandedStudents] = useState({});
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch all mentors
  const fetchMentors = async () => {
    try {
      const res = await api.get('/admin/mentors');
      setMentors(res.data.data.mentors);
    } catch (err) {
      toast.error('Failed to load mentors');
    } finally {
      setLoading(false);
    }
  };

  // Fetch all students
  const fetchAllStudents = async (sort = 'latest') => {
    setStudentsLoading(true);
    try {
      const res = await api.get(`/admin/students?sort=${sort}`);
      setAllStudents(res.data.data.students);
    } catch (err) {
      toast.error('Failed to load students');
    } finally {
      setStudentsLoading(false);
    }
  };

  // Fetch mentor's students with reports
  const fetchMentorStudents = async (mentorId) => {
    setStudentsLoading(true);
    try {
      const res = await api.get(`/admin/mentors/${mentorId}`);
      setSelectedMentor(res.data.data.mentor);
      setMentorStudents(res.data.data.students);
    } catch (err) {
      toast.error('Failed to load mentor details');
    } finally {
      setStudentsLoading(false);
    }
  };

  // Remove student
  const handleRemoveStudent = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/students/${deleteModal._id}`);
      toast.success(`Student "${deleteModal.name}" removed successfully`);
      setDeleteModal(null);
      fetchAllStudents(sortBy);
      fetchMentors(); // Refresh mentor counts
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove student');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    fetchMentors();
    fetchAllStudents();
    fetchUnreadNotifications();
  }, []);

  const fetchUnreadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setUnreadCount(res.data.data.filter(n => !n.isRead).length);
    } catch (err) {
      console.error('Failed to load notifications count', err);
    }
  };

  useEffect(() => {
    fetchAllStudents(sortBy);
  }, [sortBy]);

  const toggleStudentExpand = (id) => {
    setExpandedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

  const totalStudents = allStudents.length;
  const totalMentors = mentors.length;
  const activeInternships = allStudents.reduce(
    (acc, s) => acc + s.mentors.filter((m) => m.internshipStatus === 'active').length,
    0
  );

  return (
    <div className="dashboard">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div
          className="dashboard-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h1>🛡️ Admin Dashboard</h1>
            <p>Welcome, {user?.name} — manage mentors, students, and reports</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <button 
              className="relative p-2 rounded-full hover:bg-white/10 transition-colors text-slate-300 hover:text-white"
              onClick={() => setActiveTab('notifications')}
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            <button className="btn btn-danger btn-sm" onClick={logout}>
              Logout
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="admin-stats">
          <div className="admin-stat-card">
            <div className="admin-stat-icon purple">👨‍🏫</div>
            <div>
              <div className="admin-stat-value">{totalMentors}</div>
              <div className="admin-stat-label">Total Mentors</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon blue">👨‍🎓</div>
            <div>
              <div className="admin-stat-value">{totalStudents}</div>
              <div className="admin-stat-label">Total Students</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon green">📋</div>
            <div>
              <div className="admin-stat-value">{activeInternships}</div>
              <div className="admin-stat-label">Active Internships</div>
            </div>
          </div>
        </div>

        {/* ===== MENTORS TAB ===== */}
        {activeTab === 'mentors' && !selectedMentor && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 style={{ color: '#fff', fontSize: '18px', marginBottom: '16px' }}>
              All Mentors ({mentors.length})
            </h2>

            {loading ? (
              <div className="empty-state">
                <p>Loading mentors...</p>
              </div>
            ) : mentors.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>👨‍🏫</div>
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
                    onClick={() => {
                      fetchMentorStudents(mentor._id);
                      setActiveTab('mentors');
                    }}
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

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span className="mentor-student-count">
                        👥 {mentor.studentCount} Student{mentor.studentCount !== 1 ? 's' : ''}
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        Click to view →
                      </span>
                    </div>

                    {mentor.students.length > 0 && (
                      <div className="mentor-student-preview">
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
        )}

        {/* ===== MENTOR DETAIL (STUDENT REPORTS) ===== */}
        {activeTab === 'mentors' && selectedMentor && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <button className="admin-back-btn" onClick={() => setSelectedMentor(null)}>
              ← Back to Mentors
            </button>

            <div className="mentor-detail-header">
              <div className="mentor-avatar">
                {selectedMentor.profilePicture ? (
                  <img
                    src={`${API_BASE}${selectedMentor.profilePicture}`}
                    alt={selectedMentor.name}
                  />
                ) : (
                  selectedMentor.name?.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h2 style={{ color: '#fff', fontSize: '20px', margin: '0 0 4px' }}>
                  {selectedMentor.name}'s Students
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
                  {selectedMentor.email} · {mentorStudents.length} student
                  {mentorStudents.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {studentsLoading ? (
              <div className="empty-state">
                <p>Loading student reports...</p>
              </div>
            ) : mentorStudents.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>📭</div>
                <p>This mentor has no assigned students.</p>
              </div>
            ) : (
              mentorStudents.map((item) => (
                <div key={item.internship._id} className="student-report-card">
                  {/* Student Header */}
                  <div
                    className="student-report-header"
                    onClick={() => toggleStudentExpand(item.internship._id)}
                  >
                    <div className="student-report-info">
                      <div className="student-table-avatar">
                        {item.student?.profilePicture ? (
                          <img
                            src={`${API_BASE}${item.student.profilePicture}`}
                            alt={item.student.name}
                          />
                        ) : (
                          item.student?.name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h4 style={{ color: '#fff', fontSize: '15px', margin: '0 0 2px' }}>
                          {item.student?.name}
                        </h4>
                        <p style={{ color: '#94a3b8', fontSize: '12px', margin: 0 }}>
                          {item.student?.email} · {item.internship.title}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`meta-tag ${item.internship.status}`}>
                        {item.internship.status}
                      </span>
                      <button
                        className={`student-report-toggle ${expandedStudents[item.internship._id] ? 'expanded' : ''}`}
                      >
                        ▼
                      </button>
                    </div>
                  </div>

                  {/* Expanded Report Section */}
                  <AnimatePresence>
                    {expandedStudents[item.internship._id] && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="report-expand-section"
                      >
                        {/* Weekly Daily Records */}
                        <div style={{ marginBottom: '16px' }}>
                          <p className="report-section-title">📅 This Week's Daily Records</p>
                          <div className="weekly-dots">
                            {item.weeklyReport.dailyStatus.map((day, i) => (
                              <div key={i} className="weekly-dot-container">
                                <span className="weekly-dot-label">{day.dayName}</span>
                                <div
                                  className={`weekly-dot ${
                                    day.isFuture
                                      ? 'future'
                                      : day.submitted
                                        ? 'submitted'
                                        : 'missing'
                                  }`}
                                >
                                  {day.isFuture ? '·' : day.submitted ? '✓' : '✗'}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="weekly-summary">
                            <span style={{ color: '#94a3b8', fontSize: '13px' }}>
                              Weekly Progress:
                            </span>
                            <span
                              className={`weekly-summary-stat ${
                                item.weeklyReport.totalDays === 0
                                  ? 'good'
                                  : item.weeklyReport.submittedCount / item.weeklyReport.totalDays >= 0.7
                                    ? 'good'
                                    : item.weeklyReport.submittedCount / item.weeklyReport.totalDays >= 0.4
                                      ? 'warn'
                                      : 'bad'
                              }`}
                            >
                              {item.weeklyReport.submittedCount}/{item.weeklyReport.totalDays} days
                            </span>
                            <span style={{ color: '#64748b', fontSize: '12px' }}>
                              Total all-time records: {item.totalRecords}
                            </span>
                          </div>
                        </div>

                        {/* Assignments */}
                        <div className="report-assignments">
                          <h5>📝 Assignments ({item.assignments.length})</h5>
                          {item.assignments.length === 0 ? (
                            <p style={{ color: '#64748b', fontSize: '13px' }}>
                              No assignments yet.
                            </p>
                          ) : (
                            item.assignments.map((a) => (
                              <div key={a._id} className="report-assignment-item">
                                <span className="report-assignment-title">{a.title}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  {a.dueDate && (
                                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                                      Due: {formatDate(a.dueDate)}
                                    </span>
                                  )}
                                  <span className={`meta-tag ${a.status}`}>{a.status}</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))
            )}
          </motion.div>
        )}

        {/* ===== ALL STUDENTS TAB ===== */}
        {activeTab === 'students' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="admin-toolbar">
              <h2 style={{ color: '#fff', fontSize: '18px', margin: 0 }}>
                All Students ({allStudents.length})
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '13px', color: '#94a3b8' }}>Sort by:</span>
                <select
                  className="admin-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="latest">Latest Added</option>
                  <option value="alpha">A → Z</option>
                  <option value="alpha-desc">Z → A</option>
                </select>
              </div>
            </div>

            {studentsLoading ? (
              <div className="empty-state">
                <p>Loading students...</p>
              </div>
            ) : allStudents.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>👨‍🎓</div>
                <p>No students found in the system.</p>
              </div>
            ) : (
              <div className="students-table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Email</th>
                      <th>Mentor</th>
                      <th>Internship Duration</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allStudents.map((student) => (
                      <tr key={student._id}>
                        <td>
                          <div className="student-table-name">
                            <div className="student-table-avatar">
                              {student.profilePicture ? (
                                <img
                                  src={`${API_BASE}${student.profilePicture}`}
                                  alt={student.name}
                                />
                              ) : (
                                student.name?.charAt(0).toUpperCase()
                              )}
                            </div>
                            <span style={{ fontWeight: 500 }}>{student.name}</span>
                          </div>
                        </td>
                        <td style={{ color: '#94a3b8' }}>{student.email}</td>
                        <td>
                          {student.mentors.length > 0 ? (
                            student.mentors.map((m, i) => (
                              <span key={i} className="mentor-tag">
                                {m.mentorName}
                              </span>
                            ))
                          ) : (
                            <span className="no-mentor-tag">Unassigned</span>
                          )}
                        </td>
                        <td style={{ fontSize: '12px', color: '#cbd5e1' }}>
                          {student.mentors.length > 0 ? (
                            student.mentors.map((m, i) => {
                              if (!m.startDate || !m.endDate) return <span key={i} style={{ color: '#64748b' }}>—</span>;
                              const start = new Date(m.startDate);
                              const end = new Date(m.endDate);
                              const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
                              return (
                                <div key={i} style={{ marginBottom: i < student.mentors.length - 1 ? '4px' : 0 }}>
                                  <span>{formatDate(m.startDate)} — {formatDate(m.endDate)}</span>
                                  <span className="meta-tag date" style={{ marginLeft: '6px', fontSize: '11px', padding: '2px 6px' }}>{days} days</span>
                                </div>
                              );
                            })
                          ) : (
                            <span style={{ color: '#64748b' }}>—</span>
                          )}
                        </td>
                        <td>
                          <span className={`meta-tag ${student.status}`}>{student.status}</span>
                        </td>
                        <td style={{ color: '#94a3b8', fontSize: '13px' }}>
                          {formatDate(student.createdAt)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteModal(student)}
                          >
                            🗑️ Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

        {/* ===== NOTIFICATIONS TAB ===== */}
        {activeTab === 'notifications' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <NotificationsTab unreadCount={unreadCount} setUnreadCount={setUnreadCount} />
          </motion.div>
        )}
      </motion.div>

      {/* ===== DELETE CONFIRMATION MODAL ===== */}
      <AnimatePresence>
        {deleteModal && (
          <div className="modal-overlay" onClick={() => !deleting && setDeleteModal(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="delete-confirm-modal">
                <div className="delete-icon">
                  <span style={{ fontSize: '28px' }}>⚠️</span>
                </div>
                <h3>Remove Student</h3>
                <p>
                  Are you sure you want to remove{' '}
                  <span className="student-name-highlight">{deleteModal.name}</span>?
                </p>
                <p className="warning-text">
                  ⚠️ This action cannot be undone. All internships, daily records, assignments,
                  messages, and notifications associated with this student will be permanently
                  deleted.
                </p>
              </div>
              <div className="modal-actions" style={{ marginTop: '20px' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setDeleteModal(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-danger"
                  onClick={handleRemoveStudent}
                  disabled={deleting}
                >
                  {deleting ? 'Removing...' : '🗑️ Remove Student'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== Admin Dock Navigation ===== */}
      <div className="admin-dock-wrapper">
        <div className="admin-dock">
          <button
            className={`admin-dock-item ${activeTab === 'mentors' && !selectedMentor ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('mentors');
              setSelectedMentor(null);
            }}
          >
            <span className="dock-icon">👨‍🏫</span>
            Mentors
          </button>
          <button
            className={`admin-dock-item ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => setActiveTab('students')}
          >
            <span className="dock-icon">👨‍🎓</span>
            All Students
          </button>
          <button
            className={`admin-dock-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <span className="dock-icon relative">
              🔔
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border border-[#1e293b] rounded-full"></span>
              )}
            </span>
            Alerts
          </button>
          <div className="admin-dock-separator" />
          <button
            className="admin-dock-item"
            onClick={logout}
          >
            <span className="dock-icon">🚪</span>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
