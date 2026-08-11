import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { createPortal } from 'react-dom';
import { formatDate } from '../utils/date';
import api from '../services/api';
import ChatPanel from '../components/ChatPanel';
import FileUpload from '../components/FileUpload';
import Dock from '../components/Dock';
import DailyRecordTab from '../components/DailyRecordTab';
import NotificationsTab from '../components/NotificationsTab';
import LocationDisplay from '../components/LocationDisplay';
import KanbanBoard from '../components/KanbanBoard';
import MeetingCalendar from '../components/MeetingCalendar';
import { LightRays } from '../components/ui/light-rays';
import './dashboard.css';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const MentorDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('students');
  const [internships, setInternships] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showEditInternship, setShowEditInternship] = useState(null);
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null);

  // Form states
  const [assignmentForm, setAssignmentForm] = useState({
    title: '', description: '', dueDate: '',
  });
  const [assignmentFiles, setAssignmentFiles] = useState([]);

  // Fetch internships
  const fetchInternships = async () => {
    try {
      const res = await api.get('/internships');
      setInternships(res.data.data.internships);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load internships');
    } finally {
      setLoading(false);
    }
  };

  // Fetch assignments for selected internship
  const fetchAssignments = async (internshipId) => {
    try {
      const res = await api.get(`/assignments/internship/${internshipId}`);
      setAssignments(res.data.data.assignments);
    } catch (err) {
      console.error('Failed to fetch assignments:', err);
    }
  };

  useEffect(() => {
    fetchInternships();

    if (window.location.hash) {
      const hashTab = window.location.hash.substring(1);
      const validTabs = ['students', 'records', 'assignments', 'chat', 'notices', 'schedule'];
      if (validTabs.includes(hashTab)) {
        setActiveTab(hashTab);
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedInternship) {
      fetchAssignments(selectedInternship._id);
    }
  }, [selectedInternship]);


  // Delete internship
  const handleDeleteInternship = async () => {
    if (!deleteModal) return;
    try {
      await api.delete(`/internships/${deleteModal}`);
      toast.success('Internship deleted');
      setDeleteModal(null);
      fetchInternships();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete');
    }
  };

  // Create assignment
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedInternship) return;

    try {
      const formData = new FormData();
      formData.append('internship', selectedInternship._id);
      formData.append('assignedTo', selectedInternship.student._id);
      formData.append('title', assignmentForm.title);
      formData.append('description', assignmentForm.description);
      if (assignmentForm.dueDate) formData.append('dueDate', assignmentForm.dueDate);
      assignmentFiles.forEach((f) => formData.append('files', f));

      await api.post('/assignments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Assignment created!');
      setShowCreateAssignment(false);
      setAssignmentForm({ title: '', description: '', dueDate: '' });
      setAssignmentFiles([]);
      fetchAssignments(selectedInternship._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assignment');
    }
  };

  // Update assignment status
  const handleUpdateAssignmentStatus = async (id, status) => {
    try {
      await api.put(`/assignments/${id}`, { status });
      toast.success(`Assignment marked as ${status}`);
      fetchAssignments(selectedInternship._id);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update assignment');
    }
  };

  // Removed internal formatDate since we use the imported one
  return (
    <div className="dashboard relative min-h-screen">
      {/* Subtle background rays for premium feel */}
      <div className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-30 mix-blend-screen dark:mix-blend-plus-lighter z-0">
        <LightRays />
      </div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 pb-32">
        {/* Header */}
        {activeTab === 'students' && (
          <div className="dashboard-header flex justify-between items-start flex-wrap gap-3 mb-6 bg-white/50 dark:bg-slate-900/30 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/10 shadow-sm">
            <div>
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
                Mentor Dashboard
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome, {user?.name} — manage your students and internships</p>
            </div>
            <button className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all" onClick={logout}>
              Logout
            </button>
          </div>
        )}

        <div className="bg-white/30 dark:bg-slate-900/20 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/5 shadow-xl min-h-[500px]">
          <AnimatePresence mode="wait">
            {/* ===== STUDENTS TAB ===== */}
            {activeTab === 'students' && (
              <motion.div key="students" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-slate-900 dark:text-white text-lg font-bold m-0">
                    Students ({internships.length})
                  </h2>
                </div>

                {loading ? (
                  <div className="empty-state">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                      <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
                      <p className="text-slate-400">Loading internships...</p>
                    </div>
                  </div>
                ) : internships.length === 0 ? (
                  <div className="empty-state">
                    <div className="text-5xl mb-2">🎓</div>
                    <p>No students assigned yet.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {internships?.map((internship) => (
                      <motion.div
                        key={internship._id}
                        className="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-white/10 p-5 hover:border-primary-500/30 transition-all shadow-sm group"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setSelectedInternship(internship);
                          setActiveTab('records');
                        }}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-purple-500/20 text-primary-600 dark:text-primary-400 font-bold flex items-center justify-center border border-primary-500/20">
                              {internship.student?.profilePicture ? (
                                <img src={`${API_BASE}${internship.student.profilePicture}`} alt={internship.student.name} className="w-full h-full object-cover rounded-xl" />
                              ) : (
                                internship.student?.name?.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <h3 className="text-slate-900 dark:text-white font-semibold m-0 group-hover:text-primary-500 transition-colors">{internship.student?.name}</h3>
                              <span className={`meta-tag mt-1 inline-block ${internship.status}`}>{internship.status}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mb-4">
                          <p className="text-slate-700 dark:text-slate-200 font-medium text-sm mb-1">{internship.title}</p>
                          <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2">{internship.description}</p>
                        </div>

                        <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-white/10">
                          <span>{formatDate(internship.startDate)}</span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">to</span>
                          <span>{formatDate(internship.endDate)}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ===== RECORDS TAB ===== */}
            {activeTab === 'records' && (
              <motion.div key="records" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                {internships.length > 0 && (
                  <div className="mb-6 bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Student</label>
                    <select
                      className="w-full max-w-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                      value={selectedInternship?._id || ''}
                      onChange={(e) => {
                        const found = internships.find((i) => i._id === e.target.value);
                        setSelectedInternship(found || null);
                      }}
                    >
                      <option value="" disabled>Select a student...</option>
                      {internships?.map((i) => (
                        <option key={i._id} value={i._id}>{i.student?.name} — {i.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedInternship ? (
                  <div className="empty-state">
                    <p>Select a student to view their records.</p>
                  </div>
                ) : (
                  <>
                    <button className="mb-6 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors" onClick={() => setActiveTab('students')}>
                      ← Back to Students
                    </button>
                    <DailyRecordTab internship={selectedInternship} isMentor={true} />
                  </>
                )}
              </motion.div>
            )}

            {/* ===== ASSIGNMENTS TAB ===== */}
            {activeTab === 'assignments' && (
              <motion.div key="assignments" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                {internships.length > 0 && (
                  <div className="mb-6 bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Student</label>
                    <select
                      className="w-full max-w-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                      value={selectedInternship?._id || ''}
                      onChange={(e) => {
                        const found = internships.find((i) => i._id === e.target.value);
                        setSelectedInternship(found || null);
                      }}
                    >
                      <option value="" disabled>Select a student...</option>
                      {internships?.map((i) => (
                        <option key={i._id} value={i._id}>{i.student?.name} — {i.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedInternship ? (
                  <div className="empty-state">
                    <p>Select a student to view and create assignments.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center mb-6">
                      <button className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors" onClick={() => setActiveTab('students')}>
                        ← Back to Students
                      </button>
                      <button className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg shadow-md transition-colors font-medium text-sm" onClick={() => setShowCreateAssignment(true)}>
                        + New Assignment
                      </button>
                    </div>

                    <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-white/10 mb-6">
                      <div className="w-12 h-12 rounded-lg bg-primary-500/10 text-primary-600 flex items-center justify-center font-bold">
                        {selectedInternship.student?.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-slate-900 dark:text-white font-semibold m-0">{selectedInternship.student?.name}</h3>
                        <p className="text-slate-500 text-sm m-0">Assignments for {selectedInternship.title}</p>
                      </div>
                    </div>

                    {assignments.length === 0 ? (
                      <div className="empty-state">
                        <div className="text-5xl mb-2">📝</div>
                        <p>No assignments created yet.</p>
                      </div>
                    ) : (
                      <KanbanBoard 
                        assignments={assignments} 
                        onAssignmentUpdate={() => fetchAssignments(selectedInternship._id)}
                        isMentor={true}
                      />
                    )}
                  </>
                )}
              </motion.div>
            )}

            {/* ===== CHAT TAB ===== */}
            {activeTab === 'chat' && (
              <motion.div key="chat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="h-[600px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm">
                <ChatPanel user={user} />
              </motion.div>
            )}

            {/* ===== NOTICES TAB ===== */}
            {activeTab === 'notices' && (
              <motion.div key="notices" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <NotificationsTab />
              </motion.div>
            )}

            {/* ===== SCHEDULE TAB ===== */}
            {activeTab === 'schedule' && (
              <motion.div key="schedule" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                {internships.length > 0 && (
                  <div className="mb-6 bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Student</label>
                    <select
                      className="w-full max-w-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                      value={selectedInternship?._id || ''}
                      onChange={(e) => {
                        const found = internships.find((i) => i._id === e.target.value);
                        setSelectedInternship(found || null);
                      }}
                    >
                      <option value="" disabled>Select a student...</option>
                      {internships?.map((i) => (
                        <option key={i._id} value={i._id}>{i.student?.name} — {i.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedInternship ? (
                  <div className="empty-state">
                    <p>Select a student to view and schedule meetings.</p>
                  </div>
                ) : (
                  <>
                    <button className="mb-6 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors" onClick={() => setActiveTab('students')}>
                      ← Back to Students
                    </button>
                    <MeetingCalendar internshipId={selectedInternship._id} isMentor={true} />
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Dock */}
      <Dock
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedInternship={selectedInternship}
      />

      {/* MODALS */}
      <AnimatePresence>

        {/* Delete Internship Modal */}
        {deleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => setDeleteModal(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl p-6 border border-slate-200 dark:border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 text-red-500 text-3xl rounded-full flex items-center justify-center mx-auto mb-4 border border-red-200 dark:border-red-500/30">
                  ⚠️
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Delete Internship?</h3>
                <p className="text-slate-600 dark:text-slate-400 mb-6">
                  Are you sure you want to remove this internship assignment? This cannot be undone.
                </p>
              </div>
              <div className="flex gap-3">
                <button className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors" onClick={() => setDeleteModal(null)}>
                  Cancel
                </button>
                <button className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all" onClick={handleDeleteInternship}>
                  🗑️ Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Assignment Modal */}
      {createPortal(
        <AnimatePresence>
          {showCreateAssignment && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md" onClick={() => setShowCreateAssignment(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white/90 dark:bg-slate-900/90 w-full max-w-lg rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.3)] p-6 md:p-8 border border-white/20 dark:border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar relative overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Background decoration */}
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-primary-500/20 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300 tracking-tight">New Assignment</h2>
                      <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm font-medium">Assigning to <span className="font-bold text-primary-600 dark:text-primary-400">{selectedInternship?.student?.name}</span></p>
                    </div>
                    <button onClick={() => setShowCreateAssignment(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white transition-colors">
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleCreateAssignment} className="flex flex-col gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">Title</label>
                      <input
                        type="text"
                        className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-slate-800 transition-all shadow-sm"
                        required
                        placeholder="e.g. Build the landing page"
                        value={assignmentForm.title}
                        onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">Description</label>
                      <textarea
                        className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-slate-800 transition-all min-h-[120px] resize-y shadow-sm"
                        required
                        placeholder="Describe the tasks required..."
                        value={assignmentForm.description}
                        onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })}
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">Due Date (Optional)</label>
                      <input
                        type="date"
                        className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-slate-800 transition-all shadow-sm"
                        value={assignmentForm.dueDate}
                        onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })}
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">Reference Files</label>
                      <FileUpload
                        files={assignmentFiles}
                        setFiles={setAssignmentFiles}
                        maxFiles={3}
                      />
                    </div>
                    
                    <div className="flex gap-3 mt-6 pt-6 border-t border-slate-200 dark:border-white/10">
                      <button type="button" className="flex-1 px-4 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition-colors shadow-sm" onClick={() => setShowCreateAssignment(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="flex-1 px-4 py-3.5 bg-gradient-to-r from-primary-500 to-indigo-500 hover:from-primary-600 hover:to-indigo-600 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all transform hover:scale-[1.02]">
                        Create Assignment
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default MentorDashboard;
