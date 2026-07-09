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

import './dashboard.css';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('mentors');
  const [unreadCount, setUnreadCount] = useState(0);

  // Data
  const [mentors, setMentors] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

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
  }, []);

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
                <MentorsTab mentors={mentors} loading={loading} />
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
      <div className="admin-dock-wrapper">
        <div className="admin-dock">
          <button className={`admin-dock-item ${activeTab === 'mentors' ? 'active' : ''}`} onClick={() => setActiveTab('mentors')}>
            <span className="dock-icon">👨‍🏫</span>
            Mentors
          </button>
          <button className={`admin-dock-item ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>
            <span className="dock-icon">👥</span>
            All Students
          </button>
          <button className={`admin-dock-item ${activeTab === 'internships' ? 'active' : ''}`} onClick={() => setActiveTab('internships')}>
            <span className="dock-icon">📋</span>
            Internships
          </button>
          <button className={`admin-dock-item ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>
            <span className="dock-icon">📈</span>
            Analytics
          </button>
          <button className={`admin-dock-item ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => { window.location.href = '/chat'; }}>
            <span className="dock-icon">💬</span>
            Chat
          </button>
          <button className={`admin-dock-item ${activeTab === 'notifications' ? 'active' : ''}`} onClick={() => setActiveTab('notifications')}>
            <span className="dock-icon relative">
              🔔
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border border-[#1e293b] rounded-full"></span>}
            </span>
            Alerts
          </button>
          <div className="admin-dock-separator" />
          <button className="admin-dock-item" onClick={logout}>
            <span className="dock-icon">🚪</span>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
