import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ChatPanel from '../components/ChatPanel';
import FileUpload from '../components/FileUpload';
import Dock from '../components/Dock';
import DailyRecordTab from '../components/DailyRecordTab';
import NotificationsTab from '../components/NotificationsTab';
import { LightRays } from '../components/ui/light-rays';
import './dashboard.css';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const MentorDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('students');
  const [internships, setInternships] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showCreateInternship, setShowCreateInternship] = useState(false);
  const [showEditInternship, setShowEditInternship] = useState(null);
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null);

  // Form states
  const [internshipForm, setInternshipForm] = useState({
    student: '', title: '', description: '', startDate: '', endDate: '',
  });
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
      toast.error('Failed to load internships');
    } finally {
      setLoading(false);
    }
  };

  // Fetch available students
  const fetchStudents = async () => {
    try {
      const res = await api.get('/internships/students/available');
      setAvailableStudents(res.data.data.students);
    } catch (err) {
      console.error('Failed to fetch students:', err);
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
    fetchStudents();

    if (window.location.hash) {
      const hashTab = window.location.hash.substring(1);
      const validTabs = ['students', 'records', 'assignments', 'chat', 'notices'];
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

  // Create internship
  const handleCreateInternship = async (e) => {
    e.preventDefault();
    try {
      await api.post('/internships', internshipForm);
      toast.success('Internship created!');
      setShowCreateInternship(false);
      setInternshipForm({ student: '', title: '', description: '', startDate: '', endDate: '' });
      fetchInternships();
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create internship');
    }
  };

  // Update internship
  const handleUpdateInternship = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/internships/${showEditInternship._id}`, {
        title: showEditInternship.title,
        description: showEditInternship.description,
        startDate: showEditInternship.startDate,
        endDate: showEditInternship.endDate,
        status: showEditInternship.status,
      });
      toast.success('Internship updated!');
      setShowEditInternship(null);
      fetchInternships();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  // Delete internship
  const handleDeleteInternship = async () => {
    if (!deleteModal) return;
    try {
      await api.delete(`/internships/${deleteModal}`);
      toast.success('Internship deleted');
      setDeleteModal(null);
      fetchInternships();
    } catch (err) {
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
      toast.error('Failed to update assignment');
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const toInputDate = (d) => d ? new Date(d).toISOString().split('T')[0] : '';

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
              Mentor Dashboard
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome, {user?.name} — manage your students and internships</p>
          </div>
          <button className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all" onClick={logout}>
            Logout
          </button>
        </div>

        <div className="bg-white/30 dark:bg-slate-900/20 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/5 shadow-xl min-h-[500px]">
          <AnimatePresence mode="wait">
            {/* ===== STUDENTS TAB ===== */}
            {activeTab === 'students' && (
              <motion.div key="students" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-slate-900 dark:text-white text-lg font-bold m-0">
                    Students ({internships.length})
                  </h2>
                  <button className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg shadow-md transition-colors font-medium text-sm" onClick={() => setShowCreateInternship(true)}>
                    + Add Internship
                  </button>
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
                    <button className="px-4 py-2 mt-4 bg-primary-500/10 text-primary-600 dark:text-primary-400 font-semibold rounded-lg hover:bg-primary-500/20 transition-colors" onClick={() => setShowCreateInternship(true)}>
                      Assign a Student
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {internships.map((internship) => (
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
                      <div className="flex flex-col gap-4">
                        {assignments.map((assignment) => (
                          <div key={assignment._id} className="bg-white dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-200 dark:border-white/10 flex flex-col md:flex-row justify-between gap-4 shadow-sm">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="text-slate-900 dark:text-white font-bold text-lg m-0">{assignment.title}</h4>
                                <span className={`meta-tag ${assignment.status}`}>{assignment.status}</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 whitespace-pre-wrap">{assignment.description}</p>
                              
                              <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                {assignment.dueDate && <span>📅 Due: {formatDate(assignment.dueDate)}</span>}
                                {assignment.submittedAt && <span className="text-green-600 dark:text-green-400">✓ Submitted: {formatDate(assignment.submittedAt)}</span>}
                              </div>
                            </div>

                            <div className="flex flex-col gap-2 min-w-[150px]">
                              {assignment.status === 'submitted' && (
                                <>
                                  <button className="w-full px-3 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-700 dark:text-green-400 rounded-lg text-sm font-semibold transition-colors border border-green-500/20" onClick={() => handleUpdateAssignmentStatus(assignment._id, 'approved')}>
                                    Approve
                                  </button>
                                  <button className="w-full px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-400 rounded-lg text-sm font-semibold transition-colors border border-red-500/20" onClick={() => handleUpdateAssignmentStatus(assignment._id, 'needs_revision')}>
                                    Request Revision
                                  </button>
                                </>
                              )}
                              
                              {assignment.status === 'approved' && (
                                <div className="w-full px-3 py-2 bg-green-500/10 text-green-700 dark:text-green-400 rounded-lg text-sm font-bold border border-green-500/20 text-center">
                                  ✓ Approved
                                </div>
                              )}
                              
                              {assignment.submissionFiles?.length > 0 && (
                                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/10">
                                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Submission Files:</p>
                                  {assignment.submissionFiles.map((f, i) => (
                                    <a key={i} href={`${API_BASE}${f}`} target="_blank" rel="noopener noreferrer" className="block text-xs text-primary-600 hover:underline mb-1 truncate" title={f.split('/').pop()}>
                                      📎 {f.split('/').pop()}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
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
        {/* Create Internship Modal */}
        {showCreateInternship && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => setShowCreateInternship(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Assign New Student</h2>
              <form onSubmit={handleCreateInternship} className="flex flex-col gap-4">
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
                  <button type="button" className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors" onClick={() => setShowCreateInternship(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all">
                    Assign Student
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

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

        {/* Create Assignment Modal */}
        {showCreateAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => setShowCreateAssignment(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">New Assignment</h2>
              <p className="text-slate-500 mb-6 text-sm">Assigning to <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedInternship?.student?.name}</span></p>
              <form onSubmit={handleCreateAssignment} className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Title</label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                    required
                    value={assignmentForm.title}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                  <textarea
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all min-h-[120px] resize-y"
                    required
                    value={assignmentForm.description}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Date (Optional)</label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Reference Files</label>
                  <FileUpload
                    onFilesChange={setAssignmentFiles}
                    multiple={true}
                    maxFiles={3}
                    accept=".pdf,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
                  />
                </div>
                <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
                  <button type="button" className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors" onClick={() => setShowCreateAssignment(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all">
                    Create Assignment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MentorDashboard;
