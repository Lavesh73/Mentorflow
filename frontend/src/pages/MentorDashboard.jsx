import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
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

    // Check for hash to set initial tab (used when navigating from profile via Dock)
    if (window.location.hash) {
      const hashTab = window.location.hash.substring(1);
      const validTabs = ['students', 'records', 'assignments', 'chat', 'notices'];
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
  const handleDeleteInternship = async (id) => {
    if (!confirm('Are you sure you want to delete this internship?')) return;
    try {
      await api.delete(`/internships/${id}`);
      toast.success('Internship deleted');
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
    <div className="dashboard">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1>Mentor Dashboard</h1>
            <p>Welcome, {user?.name} — manage your students and internships</p>
          </div>
          <button className="btn btn-danger btn-sm" onClick={logout}>Logout</button>
        </div>

        {/* ===== STUDENTS TAB ===== */}
        {activeTab === 'students' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ color: '#fff', fontSize: '18px', margin: 0 }}>
                Students ({internships.length})
              </h2>
              <button className="btn btn-primary" onClick={() => setShowCreateInternship(true)}>
                + Add Internship
              </button>
            </div>

            {loading ? (
              <div className="empty-state"><p>Loading...</p></div>
            ) : internships.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>👥</div>
                <p>No students assigned yet. Create an internship to get started.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {internships.map((intern) => (
                  <div key={intern._id} className="glass-card student-card">
                    <div className="student-card-header">
                      <Link to={`/profile/${intern.student?._id}`} className="student-avatar hover:scale-105 transition-transform overflow-hidden" title="View Profile">
                        {intern.student?.profilePicture ? (
                          <img src={`${API_BASE}${intern.student.profilePicture}`} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          intern.student?.name?.charAt(0).toUpperCase()
                        )}
                      </Link>
                      <div className="student-info">
                        <h3>{intern.student?.name}</h3>
                        <p>{intern.student?.email}</p>
                      </div>
                    </div>
                    <div style={{ fontSize: '14px', color: '#cbd5e1', fontWeight: 500 }}>
                      {intern.title}
                    </div>
                    <div className="student-meta">
                      <span className={`meta-tag ${intern.status}`}>{intern.status}</span>
                      <span className="meta-tag date">
                        {formatDate(intern.startDate)} — {formatDate(intern.endDate)}
                      </span>
                      <span className="meta-tag date">{intern.durationDays} days</span>
                    </div>
                    <div className="student-card-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => {
                        setShowEditInternship({
                          ...intern,
                          startDate: toInputDate(intern.startDate),
                          endDate: toInputDate(intern.endDate),
                        });
                      }}>
                        ✏️ Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteInternship(intern._id)}>
                        🗑️ Delete
                      </button>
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
            <div className="select-panel">
              <label>Select Student / Internship</label>
              <select
                value={selectedInternship?._id || ''}
                onChange={(e) => {
                  const found = internships.find((i) => i._id === e.target.value);
                  setSelectedInternship(found || null);
                }}
              >
                <option value="">— Select —</option>
                {internships.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.student?.name} — {i.title}
                  </option>
                ))}
              </select>
            </div>

            {selectedInternship && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h2 style={{ color: '#fff', fontSize: '18px', margin: 0 }}>
                    Assignments for {selectedInternship.student?.name}
                  </h2>
                  <button className="btn btn-primary" onClick={() => setShowCreateAssignment(true)}>
                    + Create Assignment
                  </button>
                </div>

                {assignments.length === 0 ? (
                  <div className="empty-state">
                    <div style={{ fontSize: '48px' }}>📝</div>
                    <p>No assignments yet. Create one to assign work.</p>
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
                        {a.files && a.files.length > 0 && (
                          <div className="assignment-files">
                            {a.files.map((f, i) => (
                              <a key={i} href={`${API_BASE}${f.path}`} target="_blank" rel="noopener noreferrer" className="assignment-file-link">
                                📎 {f.originalName}
                              </a>
                            ))}
                          </div>
                        )}
                        {a.submission && a.submission.submittedAt && (
                          <div style={{ marginTop: '8px', padding: '10px', background: 'rgba(139,92,246,0.1)', borderRadius: '10px' }}>
                            <p style={{ fontSize: '12px', fontWeight: 600, color: '#a78bfa', margin: '0 0 4px' }}>📥 Student Submission</p>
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
                            <p style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                              Submitted: {formatDate(a.submission.submittedAt)}
                            </p>
                          </div>
                        )}
                        <div className="student-card-actions">
                          {a.status === 'submitted' && (
                            <button className="btn btn-primary btn-sm" onClick={() => handleUpdateAssignmentStatus(a._id, 'reviewed')}>
                              ✅ Mark Reviewed
                            </button>
                          )}
                          {a.status === 'pending' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => handleUpdateAssignmentStatus(a._id, 'in-progress')}>
                              🔄 Mark In-Progress
                            </button>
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

        {/* ===== RECORDS TAB ===== */}
        {activeTab === 'records' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 style={{ color: '#fff', fontSize: '18px', marginBottom: '16px' }}>Daily Records</h2>
            <DailyRecordTab internships={internships} role="mentor" />
          </motion.div>
        )}

        {/* ===== NOTICES TAB ===== */}
        {activeTab === 'notices' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <NotificationsTab />
          </motion.div>
        )}

        {/* ===== CHAT TAB ===== */}
        {activeTab === 'chat' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="select-panel">
              <label>Select Student / Internship</label>
              <select
                value={selectedInternship?._id || ''}
                onChange={(e) => {
                  const found = internships.find((i) => i._id === e.target.value);
                  setSelectedInternship(found || null);
                }}
              >
                <option value="">— Select —</option>
                {internships.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.student?.name} — {i.title}
                  </option>
                ))}
              </select>
            </div>

            {selectedInternship ? (
              <>
                <h2 style={{ color: '#fff', fontSize: '18px', margin: '0 0 16px' }}>
                  💬 Chat with {selectedInternship.student?.name}
                </h2>
                <ChatPanel internshipId={selectedInternship._id} />
              </>
            ) : (
              <div className="empty-state">
                <div style={{ fontSize: '48px' }}>💬</div>
                <p>Select a student to start chatting</p>
              </div>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* ===== CREATE INTERNSHIP MODAL ===== */}
      {showCreateInternship && (
        <div className="modal-overlay" onClick={() => setShowCreateInternship(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Internship</h2>
            <form onSubmit={handleCreateInternship}>
              <div className="modal-field">
                <label>Student</label>
                <select required value={internshipForm.student} onChange={(e) => setInternshipForm({ ...internshipForm, student: e.target.value })}>
                  <option value="">— Select Student —</option>
                  {availableStudents.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} ({s.email})</option>
                  ))}
                </select>
              </div>
              <div className="modal-field">
                <label>Title</label>
                <input required placeholder="e.g., Web Development Intern" value={internshipForm.title} onChange={(e) => setInternshipForm({ ...internshipForm, title: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <textarea placeholder="Internship description..." value={internshipForm.description} onChange={(e) => setInternshipForm({ ...internshipForm, description: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Start Date</label>
                <input required type="date" value={internshipForm.startDate} onChange={(e) => setInternshipForm({ ...internshipForm, startDate: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>End Date</label>
                <input required type="date" value={internshipForm.endDate} onChange={(e) => setInternshipForm({ ...internshipForm, endDate: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateInternship(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== EDIT INTERNSHIP MODAL ===== */}
      {showEditInternship && (
        <div className="modal-overlay" onClick={() => setShowEditInternship(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Edit Internship</h2>
            <form onSubmit={handleUpdateInternship}>
              <div className="modal-field">
                <label>Title</label>
                <input required value={showEditInternship.title} onChange={(e) => setShowEditInternship({ ...showEditInternship, title: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <textarea value={showEditInternship.description || ''} onChange={(e) => setShowEditInternship({ ...showEditInternship, description: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Start Date</label>
                <input required type="date" value={showEditInternship.startDate} onChange={(e) => setShowEditInternship({ ...showEditInternship, startDate: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>End Date</label>
                <input required type="date" value={showEditInternship.endDate} onChange={(e) => setShowEditInternship({ ...showEditInternship, endDate: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Status</label>
                <select value={showEditInternship.status} onChange={(e) => setShowEditInternship({ ...showEditInternship, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditInternship(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== CREATE ASSIGNMENT MODAL ===== */}
      {showCreateAssignment && (
        <div className="modal-overlay" onClick={() => setShowCreateAssignment(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Assignment</h2>
            <form onSubmit={handleCreateAssignment}>
              <div className="modal-field">
                <label>Title</label>
                <input required placeholder="Assignment title" value={assignmentForm.title} onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <textarea placeholder="Detailed instructions..." value={assignmentForm.description} onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Due Date (Optional)</label>
                <input type="date" value={assignmentForm.dueDate} onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} />
              </div>
              <div className="modal-field">
                <label>Attachments</label>
                <FileUpload files={assignmentFiles} setFiles={setAssignmentFiles} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateAssignment(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Assignment</button>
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

export default MentorDashboard;
