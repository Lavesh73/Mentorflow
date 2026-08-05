import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ChatPanel from '../components/ChatPanel';
import FileUpload from '../components/FileUpload';
import Dock from '../components/Dock';
import DailyRecordTab from '../components/DailyRecordTab';
import NotificationsTab from '../components/NotificationsTab';
import StudentAnalytics from '../components/StudentAnalytics';
import { LightRays } from '../components/ui/light-rays';
import { getLocation } from '../utils/getLocation';
import './dashboard.css';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const StudentDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('internship');
  const [internships, setInternships] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  // Submission modal
  const [showSubmitModal, setShowSubmitModal] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFiles, setSubmissionFiles] = useState([]);

  // Fetch internships
  const fetchInternships = useCallback(async () => {
    try {
      const res = await api.get('/internships');
      const data = res.data.data.internships;
      setInternships(data);
      if (data.length > 0 && !selectedInternship) {
        setSelectedInternship(data[0]);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load internships');
    } finally {
      setLoading(false);
    }
  }, [selectedInternship]);

  // Fetch assignments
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
      const validTabs = ['internship', 'records', 'assignments', 'chat', 'notices'];
      if (validTabs.includes(hashTab)) {
        setActiveTab(hashTab);
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, [fetchInternships]);

  useEffect(() => {
    if (selectedInternship) {
      fetchAssignments(selectedInternship._id);
    }
  }, [selectedInternship]);

  // Submit assignment
  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!showSubmitModal) return;

    try {
      let location;
      try {
        location = await getLocation();
      } catch (locErr) {
        toast.error(locErr.message || "Location is required to submit assignments.");
        return;
      }

      const formData = new FormData();
      formData.append('text', submissionText);
      formData.append('latitude', location.latitude);
      formData.append('longitude', location.longitude);
      submissionFiles.forEach((f) => formData.append('files', f));

      await api.put(`/assignments/${showSubmitModal._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Assignment submitted!');
      setShowSubmitModal(null);
      setSubmissionText('');
      setSubmissionFiles([]);
      fetchAssignments(selectedInternship._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

  return (
    <div className="dashboard relative min-h-screen">
      {/* Subtle background rays for premium feel */}
      <div className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-30 mix-blend-screen dark:mix-blend-plus-lighter z-0">
        <LightRays />
      </div>

      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 pb-32">
        {/* Header */}
        {activeTab === 'internship' && (
          <div className="dashboard-header flex justify-between items-start flex-wrap gap-3 mb-6 bg-white/50 dark:bg-slate-900/30 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/10 shadow-sm">
            <div>
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
                Student Dashboard
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome, {user?.name} — track your internship and assignments</p>
            </div>
            <button className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all" onClick={logout}>
              Logout
            </button>
          </div>
        )}

        <div className="bg-white/30 dark:bg-slate-900/20 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/50 dark:border-white/5 shadow-xl min-h-[500px]">
          <AnimatePresence mode="wait">
            {/* ===== INTERNSHIP TAB ===== */}
            {activeTab === 'internship' && (
              <motion.div key="internship" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                <h2 className="text-slate-900 dark:text-white text-lg font-bold mb-6">Your Internships</h2>
                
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
                    <p>You have not been assigned to any internship yet.</p>
                    <p className="text-sm text-slate-500 mt-2">Your mentor will assign you when ready.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {internships.map((intern) => (
                      <motion.div
                        key={intern._id}
                        className={`bg-white dark:bg-slate-800/50 rounded-2xl border p-5 transition-all shadow-sm group cursor-pointer ${selectedInternship?._id === intern._id ? 'border-primary-500 shadow-primary-500/10' : 'border-slate-200 dark:border-white/10 hover:border-primary-500/30'}`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedInternship(intern)}
                      >
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 text-blue-600 dark:text-cyan-400 font-bold flex items-center justify-center border border-blue-500/20">
                            {intern.mentor?.profilePicture ? (
                              <img src={`${API_BASE}${intern.mentor.profilePicture}`} alt="Avatar" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                              intern.mentor?.name?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <h3 className="text-slate-900 dark:text-white font-semibold m-0">{intern.mentor?.name}</h3>
                            <p className="text-slate-500 dark:text-slate-400 text-xs m-0">Mentor</p>
                          </div>
                        </div>
                        
                        <div className="mb-4">
                          <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{intern.title}</h4>
                          {intern.description && <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{intern.description}</p>}
                        </div>

                        <div className="flex flex-wrap gap-2 mb-4">
                          <span className={`meta-tag ${intern.status}`}>{intern.status}</span>
                          <span className="meta-tag date">{intern.durationDays} days</span>
                        </div>

                        <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-white/10">
                          <span>{formatDate(intern.startDate)}</span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">to</span>
                          <span>{formatDate(intern.endDate)}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
                
                {selectedInternship && (
                  <div className="mt-8 pt-8 border-t border-slate-200 dark:border-white/10">
                    <StudentAnalytics internship={selectedInternship} />
                  </div>
                )}
              </motion.div>
            )}

            {/* ===== ASSIGNMENTS TAB ===== */}
            {activeTab === 'assignments' && (
              <motion.div key="assignments" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                {internships.length > 1 && (
                  <div className="mb-6 bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Internship to view Assignments</label>
                    <select
                      className="w-full max-w-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                      value={selectedInternship?._id || ''}
                      onChange={(e) => {
                        const found = internships.find((i) => i._id === e.target.value);
                        setSelectedInternship(found || null);
                      }}
                    >
                      {internships.map((i) => (
                        <option key={i._id} value={i._id}>{i.title} — Mentor: {i.mentor?.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedInternship ? (
                  <div className="empty-state">
                    <p>No internship selected</p>
                  </div>
                ) : assignments.length === 0 ? (
                  <div className="empty-state">
                    <div className="text-5xl mb-2">📝</div>
                    <p>No assignments yet. Your mentor will assign tasks soon.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {assignments.map((a) => (
                      <div key={a._id} className="bg-white dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-200 dark:border-white/10 flex flex-col md:flex-row justify-between gap-4 shadow-sm">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="text-slate-900 dark:text-white font-bold text-lg m-0">{a.title}</h4>
                            <span className={`meta-tag ${a.status}`}>{a.status}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 whitespace-pre-wrap">{a.description}</p>
                          
                          <div className="flex flex-wrap gap-4 text-xs text-slate-500 mb-4">
                            {a.dueDate && <span>📅 Due: {formatDate(a.dueDate)}</span>}
                            {a.submittedAt && <span className="text-green-600 dark:text-green-400">✓ Submitted: {formatDate(a.submittedAt)}</span>}
                          </div>
                          
                          {a.files?.length > 0 && (
                            <div className="pt-3 border-t border-slate-100 dark:border-white/10">
                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Reference Files:</p>
                              <div className="flex flex-wrap gap-2">
                                {a.files.map((f, i) => (
                                  <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 rounded-lg text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 transition-colors border border-slate-200 dark:border-white/5" title={f.originalName || f.filename}>
                                    📎 {f.originalName || f.filename}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 min-w-[150px] justify-start md:items-end">
                          {a.status === 'pending' || a.status === 'needs_revision' ? (
                            <button className="w-full md:w-auto px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all text-sm" onClick={() => setShowSubmitModal(a)}>
                              Submit Work
                            </button>
                          ) : null}
                          
                          {a.submission?.files?.length > 0 && (
                            <div className="w-full bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-white/5 mt-2">
                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Your Submission:</p>
                              {a.submission.files.map((f, i) => (
                                <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noopener noreferrer" className="block text-xs text-slate-600 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 transition-colors mb-1 truncate">
                                  📎 {f.originalName || f.filename}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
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
                    <p>Select an internship to view records.</p>
                  </div>
                ) : (
                  <DailyRecordTab internship={selectedInternship} isMentor={false} />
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

      {/* Submit Assignment Modal */}
      <AnimatePresence>
        {showSubmitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm" onClick={() => setShowSubmitModal(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Submit Assignment</h2>
              <p className="text-slate-500 mb-6 text-sm">Submitting for <span className="font-semibold text-slate-700 dark:text-slate-300">{showSubmitModal.title}</span></p>
              
              <form onSubmit={handleSubmitAssignment} className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes / Links (Optional)</label>
                  <textarea
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary-500 transition-all min-h-[100px] resize-y"
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Add comments or links to your work..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Upload Work</label>
                  <FileUpload
                    onFilesChange={setSubmissionFiles}
                    multiple={true}
                    maxFiles={3}
                    accept=".pdf,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
                  />
                </div>
                <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
                  <button type="button" className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors" onClick={() => setShowSubmitModal(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/25 transition-all">
                    Submit Work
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

export default StudentDashboard;
