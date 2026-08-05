import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import NotificationsTab from '../components/NotificationsTab';
import AdminAnalytics from '../components/AdminAnalytics';
import { LightRays } from '../components/ui/light-rays';

// Extracted Components
import AdminStats from '../components/admin/AdminStats';
import MentorsTab from '../components/admin/MentorsTab';
import StudentsTab from '../components/admin/StudentsTab';
import InternshipsTab from '../components/admin/InternshipsTab';
import Dock from '../components/Dock';

import './dashboard.css';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('mentors');
  const [unreadCount, setUnreadCount] = useState(0);

  // Data
  const [mentors, setMentors] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [internshipForm, setInternshipForm] = useState({
    mentor: '', student: '', title: '', description: '', startDate: '', endDate: '',
  });
  const [mentorForm, setMentorForm] = useState({ name: '', email: '', password: '' });
  const [isCreatingMentor, setIsCreatingMentor] = useState(false);

  // UI state
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [sortBy, setSortBy] = useState('latest');
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch all mentors
  const fetchMentors = async () => {
    try {
      const res = await api.get('/admin/mentors');
      setMentors(res.data.data.mentors);
    } catch (err) {
      console.error(err);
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
      console.error(err);
      toast.error('Failed to load students');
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
      fetchMentors();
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
    fetchAvailableStudents();
  }, []);

  const fetchAvailableStudents = async () => {
    try {
      const res = await api.get('/internships/students/available');
      setAvailableStudents(res.data.data.students);
    } catch (err) {
      console.error('Failed to fetch available students', err);
    }
  };

  const handleCreateInternship = async (e) => {
    e.preventDefault();
    try {
      await api.post('/internships', internshipForm);
      toast.success('Internship assigned successfully!');
      setInternshipForm({ mentor: '', student: '', title: '', description: '', startDate: '', endDate: '' });
      fetchAvailableStudents();
      fetchAllStudents(sortBy);
      setActiveTab('internships');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create internship');
    }
  };

  const handleCreateMentor = async (e) => {
    e.preventDefault();
    setIsCreatingMentor(true);
    try {
      await api.post('/admin/mentors', mentorForm);
      toast.success('Mentor created successfully!');
      setMentorForm({ name: '', email: '', password: '' });
      fetchMentors();
      setActiveTab('mentors');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create mentor');
    } finally {
      setIsCreatingMentor(false);
    }
  };

  useEffect(() => {
    fetchAllStudents(sortBy);
  }, [sortBy]);

  const fetchUnreadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setUnreadCount(res.data.data.filter((n) => !n.isRead).length);
    } catch (err) {
      console.error('Failed to load notifications count', err);
    }
  };

  const totalStudents = allStudents.length;
  const totalMentors = mentors.length;
  const activeInternships = allStudents.reduce(
    (acc, s) => acc + s.mentors.filter((m) => m.internshipStatus === 'active').length,
    0
  );

  return (
    <div className="dashboard relative min-h-screen">
      {/* Subtle background rays for premium feel */}
      <div className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-30 mix-blend-screen dark:mix-blend-plus-lighter z-0">
        <LightRays />
      </div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 pb-32">
        {/* Header */}
        <div className="dashboard-header flex justify-between items-start flex-wrap gap-3 mb-6 bg-white/50 dark:bg-slate-900/30 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/10 shadow-sm">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
              🛡️ Admin Dashboard
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome, {user?.name} — manage mentors, students, and reports</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              className="relative p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm hover:shadow-md border border-slate-200 dark:border-white/10 transition-all text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-white"
              onClick={() => setActiveTab('notifications')}
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full px-1 shadow-lg shadow-red-500/30 border border-white dark:border-slate-800">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            <button className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all" onClick={logout}>
              Logout
            </button>
          </div>
        </div>

        {/* Clickable Stats Row */}
        <AdminStats
          totalMentors={totalMentors}
          totalStudents={totalStudents}
          activeInternships={activeInternships}
          setActiveTab={setActiveTab}
        />

        {/* Tab Content with AnimatePresence for super smooth transitions */}
        <div className="bg-white/30 dark:bg-slate-900/20 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/5 shadow-xl min-h-[500px]">
          <AnimatePresence mode="wait">
            {activeTab === 'analytics' && (
              <motion.div key="analytics" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <AdminAnalytics />
              </motion.div>
            )}

            {activeTab === 'mentors' && (
              <motion.div key="mentors" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <MentorsTab mentors={mentors} loading={loading} fetchMentors={fetchMentors} setActiveTab={setActiveTab} />
              </motion.div>
            )}

            {activeTab === 'students' && (
              <motion.div key="students" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <StudentsTab
                  allStudents={allStudents}
                  studentsLoading={studentsLoading}
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                  setDeleteModal={setDeleteModal}
                />
              </motion.div>
            )}

            {activeTab === 'internships' && (
              <motion.div key="internships" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <InternshipsTab allStudents={allStudents} studentsLoading={studentsLoading} />
              </motion.div>
            )}

            {activeTab === 'add-intern' && (
              <motion.div key="add-intern" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-white/10 p-6 md:p-8">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Assign New Student</h2>
                  <form onSubmit={handleCreateInternship} className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Mentor</label>
                        <select
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                          required
                          value={internshipForm.mentor}
                          onChange={(e) => setInternshipForm({ ...internshipForm, mentor: e.target.value })}
                        >
                          <option value="">Select a mentor</option>
                          {mentors.map((m) => (
                            <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Student</label>
                        <select
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                          required
                          value={internshipForm.student}
                          onChange={(e) => setInternshipForm({ ...internshipForm, student: e.target.value })}
                        >
                          <option value="">Select a student</option>
                          {availableStudents.map((s) => (
                            <option key={s._id} value={s._id}>{s.name} ({s.email})</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Internship Title</label>
                      <input
                        type="text"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                        required
                        value={internshipForm.title}
                        onChange={(e) => setInternshipForm({ ...internshipForm, title: e.target.value })}
                        placeholder="e.g. Frontend React Intern"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                      <textarea
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all min-h-[100px] resize-y"
                        required
                        value={internshipForm.description}
                        onChange={(e) => setInternshipForm({ ...internshipForm, description: e.target.value })}
                        placeholder="Goals and expectations..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
                        <input
                          type="date"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                          required
                          value={internshipForm.startDate}
                          onChange={(e) => setInternshipForm({ ...internshipForm, startDate: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date</label>
                        <input
                          type="date"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                          required
                          value={internshipForm.endDate}
                          onChange={(e) => setInternshipForm({ ...internshipForm, endDate: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
                      <button type="button" className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors" onClick={() => setActiveTab('internships')}>
                        Cancel
                      </button>
                      <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all">
                        Assign Student
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

            {activeTab === 'add-mentor' && (
              <motion.div key="add-mentor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-white/10 p-6 md:p-8">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Register New Mentor</h2>
                  <form onSubmit={handleCreateMentor} className="flex flex-col gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                      <input
                        type="text"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                        required
                        value={mentorForm.name}
                        onChange={(e) => setMentorForm({ ...mentorForm, name: e.target.value })}
                        placeholder="e.g. Dr. Jane Smith"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                      <input
                        type="email"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                        required
                        value={mentorForm.email}
                        onChange={(e) => setMentorForm({ ...mentorForm, email: e.target.value })}
                        placeholder="mentor@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                      <input
                        type="password"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                        required
                        minLength={6}
                        value={mentorForm.password}
                        onChange={(e) => setMentorForm({ ...mentorForm, password: e.target.value })}
                        placeholder="At least 6 characters"
                      />
                    </div>
                    <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
                      <button type="button" className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors disabled:opacity-50" onClick={() => setActiveTab('mentors')} disabled={isCreatingMentor}>
                        Cancel
                      </button>
                      <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all disabled:opacity-50 flex justify-center items-center gap-2" disabled={isCreatingMentor}>
                        {isCreatingMentor ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            Registering...
                          </>
                        ) : (
                          'Register Mentor'
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div key="notifications" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <NotificationsTab unreadCount={unreadCount} setUnreadCount={setUnreadCount} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => !deleting && setDeleteModal(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl p-6 border border-slate-200 dark:border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 text-red-500 text-3xl rounded-full flex items-center justify-center mx-auto mb-4 border border-red-200 dark:border-red-500/30 shadow-inner">
                  ⚠️
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Remove Student</h3>
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  Are you sure you want to remove <span className="font-semibold text-slate-900 dark:text-white">{deleteModal.name}</span>?
                </p>
                <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 text-sm p-4 rounded-2xl text-left mb-6 leading-relaxed">
                  <strong>Warning:</strong> This action cannot be undone. All internships, daily records, assignments, messages, and notifications associated with this student will be permanently deleted.
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors disabled:opacity-50"
                  onClick={() => setDeleteModal(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all disabled:opacity-50 flex justify-center items-center gap-2"
                  onClick={handleRemoveStudent}
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Removing...
                    </>
                  ) : (
                    '🗑️ Remove Student'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Dock Navigation */}
      <Dock activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
};

export default AdminDashboard;
