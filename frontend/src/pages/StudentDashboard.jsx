import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ChatPanel from '../components/ChatPanel';
import FileUpload from '../components/FileUpload';
import Dock from '../components/Dock';
import DailyRecordTab from '../components/DailyRecordTab';
import NotificationsTab from '../components/NotificationsTab';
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
  const fetchInternships = async () => {
    try {
      const res = await api.get('/internships');
      const data = res.data.data.internships;
      setInternships(data);
      if (data.length > 0 && !selectedInternship) {
        setSelectedInternship(data[0]);
      }
    } catch (err) {
      toast.error('Failed to load internships');
    } finally {
      setLoading(false);
    }
  };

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

    // Check for hash to set initial tab (used when navigating from profile via Dock)
    if (window.location.hash) {
      const hashTab = window.location.hash.substring(1);
      const validTabs = ['internship', 'records', 'assignments', 'chat', 'notices'];
      if (validTabs.includes(hashTab)) {
        setActiveTab(hashTab);
        // Clean up hash
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);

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
      const formData = new FormData();
      formData.append('text', submissionText);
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
    <div className="dashboard">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1>Student Dashboard</h1>
            <p>Welcome, {user?.name} — track your internship and assignments</p>
          </div>
          <button className="btn btn-danger btn-sm" onClick={logout}>Logout</button>
        </div>

        {/* ===== INTERNSHIP TAB ===== */}
        {activeTab === 'internship' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {loading ? (
              <div className="empty-state"><p>Loading...</p></div>
            ) : internships.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>🎓</div>
                <p>You have not been assigned to any internship yet.</p>
                <p style={{ fontSize: '13px', marginTop: '4px' }}>Your mentor will assign you when ready.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {internships.map((intern) => (
                  <div
                    key={intern._id}
                    className="glass-card student-card"
                    style={{ cursor: 'pointer', border: selectedInternship?._id === intern._id ? '1px solid #8b5cf6' : undefined }}
                    onClick={() => setSelectedInternship(intern)}
                  >
                    <div className="student-card-header">
                      <div className="student-avatar overflow-hidden" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                        {intern.mentor?.profilePicture ? (
                          <img src={`${API_BASE}${intern.mentor.profilePicture}`} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          intern.mentor?.name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="student-info">
                        <h3>Mentor: {intern.mentor?.name}</h3>
                        <p>{intern.mentor?.email}</p>
                      </div>
                    </div>
                    <div style={{ fontSize: '16px', color: '#fff', fontWeight: 600 }}>
                      {intern.title}
                    </div>
                    {intern.description && (
                      <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>{intern.description}</p>
                    )}
                    <div className="student-meta">
                      <span className={`meta-tag ${intern.status}`}>{intern.status}</span>
                      <span className="meta-tag date">
                        {formatDate(intern.startDate)} — {formatDate(intern.endDate)}
                      </span>
                      <span className="meta-tag date">{intern.durationDays} days</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== ASSIGNMENTS TAB ===== */}
        {activeTab === 'assignments' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {internships.length > 1 && (
              <div className="select-panel">
                <label>Select Internship</label>
                <select
                  value={selectedInternship?._id || ''}
                  onChange={(e) => {
                    const found = internships.find((i) => i._id === e.target.value);
                    setSelectedInternship(found || null);
                  }}
                >
                  {internships.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.title} — Mentor: {i.mentor?.name}
                    </option>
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
                <div style={{ fontSize: '48px' }}>📝</div>
                <p>No assignments yet. Your mentor will assign tasks soon.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {assignments.map((a) => (
                  <div key={a._id} className="glass-card assignment-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <h4>{a.title}</h4>
                      <span className={`meta-tag ${a.status}`}>{a.status}</span>
                    </div>
                    {a.description && <p>{a.description}</p>}
                    {a.dueDate && (
                      <p style={{ fontSize: '12px', color: '#fbbf24' }}>Due: {formatDate(a.dueDate)}</p>
                    )}
                    <p style={{ fontSize: '11px', color: '#64748b' }}>
                      From: {a.createdBy?.name} • {formatDate(a.createdAt)}
                    </p>
                    {a.files && a.files.length > 0 && (
                      <div className="assignment-files">
                        {a.files.map((f, i) => (
                          <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noopener noreferrer" className="assignment-file-link">
                            📎 {f.originalName}
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Submission status */}
                    {a.submission && a.submission.submittedAt ? (
                      <div style={{ marginTop: '8px', padding: '10px', background: 'rgba(34,197,94,0.1)', borderRadius: '10px' }}>
                        <p style={{ fontSize: '12px', fontWeight: 600, color: '#4ade80', margin: '0 0 4px' }}>✅ Submitted</p>
                        {a.submission.text && <p style={{ fontSize: '13px', margin: '4px 0' }}>{a.submission.text}</p>}
                        {a.submission.files && a.submission.files.length > 0 && (
                          <div className="assignment-files">
                            {a.submission.files.map((f, i) => (
                              <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noopener noreferrer" className="assignment-file-link">
                                📎 {f.originalName}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="student-card-actions">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setShowSubmitModal(a);
                            setSubmissionText('');
                            setSubmissionFiles([]);
                          }}
                        >
                          📤 Submit Work
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== CHAT TAB ===== */}
        {activeTab === 'chat' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {internships.length > 1 && (
              <div className="select-panel">
                <label>Select Internship</label>
                <select
                  value={selectedInternship?._id || ''}
                  onChange={(e) => {
                    const found = internships.find((i) => i._id === e.target.value);
                    setSelectedInternship(found || null);
                  }}
                >
                  {internships.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.title} — Mentor: {i.mentor?.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedInternship ? (
              <>
                <h2 style={{ color: '#fff', fontSize: '18px', margin: '0 0 16px' }}>
                  💬 Chat with {selectedInternship.mentor?.name}
                </h2>
                <ChatPanel internshipId={selectedInternship._id} />
              </>
            ) : (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>💬</div>
                <p>No internship assigned yet</p>
              </div>
            )}
          </motion.div>
        )}
        {/* ===== RECORDS TAB ===== */}
        {activeTab === 'records' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 style={{ color: '#fff', fontSize: '18px', marginBottom: '16px' }}>Daily Records</h2>
            <DailyRecordTab internships={internships} role="student" />
          </motion.div>
        )}

        {/* ===== NOTICES TAB ===== */}
        {activeTab === 'notices' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <NotificationsTab />
          </motion.div>
        )}
      </motion.div>

      {/* ===== SUBMIT ASSIGNMENT MODAL ===== */}
      {showSubmitModal && (
        <div className="modal-overlay" onClick={() => setShowSubmitModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Submit Assignment</h2>
            <p style={{ color: '#94a3b8', fontSize: '14px', margin: '0 0 16px' }}>
              Submitting: <strong style={{ color: '#e2e8f0' }}>{showSubmitModal.title}</strong>
            </p>
            <form onSubmit={handleSubmitAssignment}>
              <div className="modal-field">
                <label>Your Response</label>
                <textarea
                  placeholder="Describe your work, notes, or comments..."
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="modal-field">
                <label>Upload Files (audio, video, PDF, images, etc.)</label>
                <FileUpload files={submissionFiles} setFiles={setSubmissionFiles} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSubmitModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MacOS Dock Navigation */}
      <Dock activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
};

export default StudentDashboard;
