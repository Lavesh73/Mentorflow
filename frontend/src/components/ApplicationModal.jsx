import { motion } from 'framer-motion';
import { X, CheckCircle, XCircle } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatDate } from '../utils/date';
import '../pages/dashboard.css';

const ApplicationModal = ({ applicationId, onClose, onActionComplete }) => {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchApplication();
  }, [applicationId]);

  const fetchApplication = useCallback(async () => {
    try {
      const res = await api.get('/admin/applications'); 
      const app = res.data.data.find(a => a._id === applicationId);
      if (app) {
        setApplication(app);
      } else {
        toast.error('Application not found');
        onClose();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load application details');
    } finally {
      setLoading(false);
    }
  }, [applicationId, onClose]);

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  const handleStatusChange = async (status) => {
    setActionLoading(true);
    try {
      await api.put(`/admin/applications/${applicationId}/status`, { status });
      toast.success(`Application ${status} successfully`);
      if (onActionComplete) onActionComplete(applicationId, status);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${status} application`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return createPortal(
      <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm" style={{ zIndex: 100 }}>
        <div className="glass-card p-8 rounded-2xl">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-700 dark:text-slate-300">Loading application...</p>
        </div>
      </div>,
      document.body
    );
  }

  if (!application) return null;

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" style={{ zIndex: 100 }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-slate-100 dark:bg-slate-900 border border-slate-900/10 dark:border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
      >
        <div className="flex justify-between items-center p-5 border-b border-slate-900/10 dark:border-white/10 bg-slate-900/50 dark:bg-white/50 dark:bg-slate-800/50">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Student Application Proforma</h2>
          <button onClick={onClose} className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white rounded-lg hover:bg-slate-900/5 dark:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
          <section>
            <h3 className="text-lg font-semibold text-primary-400 mb-4 border-b border-slate-900/10 dark:border-white/10 pb-2">Personal Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Name of Student</span><span className="text-slate-900 dark:text-white font-medium">{application.name}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Father's Name</span><span className="text-slate-900 dark:text-white font-medium">{application.fatherName}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Email</span><span className="text-slate-900 dark:text-white font-medium">{application.email}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Phone/Mobile</span><span className="text-slate-900 dark:text-white font-medium">{application.phone}</span></div>
              <div className="md:col-span-2"><span className="text-slate-600 dark:text-slate-400 text-sm block">Address</span><span className="text-slate-900 dark:text-white font-medium">{application.address}</span></div>
            </div>
          </section>

          <section>
            <h3 className="text-lg font-semibold text-primary-400 mb-4 border-b border-slate-900/10 dark:border-white/10 pb-2">Academic & Institute Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Institute Name</span><span className="text-slate-900 dark:text-white font-medium">{application.instituteName}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Institute Email</span><span className="text-slate-900 dark:text-white font-medium">{application.instituteEmail}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Institute Phone</span><span className="text-slate-900 dark:text-white font-medium">{application.institutePhone}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Subject</span><span className="text-slate-900 dark:text-white font-medium">{application.subject}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Year/Semester</span><span className="text-slate-900 dark:text-white font-medium">{application.yearSemester}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">CGPA/Percentage</span><span className="text-slate-900 dark:text-white font-medium">{application.cgpaPercentage}</span></div>
            </div>
          </section>

          <section>
            <h3 className="text-lg font-semibold text-primary-400 mb-4 border-b border-slate-900/10 dark:border-white/10 pb-2">Training Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2"><span className="text-slate-600 dark:text-slate-400 text-sm block">Proposed Topic</span><span className="text-slate-900 dark:text-white font-medium">{application.proposedTopic}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Training From</span><span className="text-slate-900 dark:text-white font-medium">{formatDate(application.trainingFrom)}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Training To</span><span className="text-slate-900 dark:text-white font-medium">{formatDate(application.trainingTo)}</span></div>
              <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Category</span><span className="text-slate-900 dark:text-white font-medium">{application.category}</span></div>
              {application.categoryEmployeeName && (
                <div><span className="text-slate-600 dark:text-slate-400 text-sm block">Employee/Personnel Name</span><span className="text-slate-900 dark:text-white font-medium">{application.categoryEmployeeName}</span></div>
              )}
            </div>
          </section>
        </div>

        <div className="p-5 border-t border-slate-900/10 dark:border-white/10 bg-slate-900/50 dark:bg-white/50 dark:bg-slate-800/50 flex justify-end gap-3">
          {application.status === 'pending' ? (
            <>
              <button 
                className="px-4 py-2 rounded-lg font-medium bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors flex items-center gap-2"
                onClick={() => handleStatusChange('rejected')}
                disabled={actionLoading}
              >
                <XCircle className="w-5 h-5" /> Reject
              </button>
              <button 
                className="px-6 py-2 rounded-lg font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition-colors flex items-center gap-2"
                onClick={() => handleStatusChange('approved')}
                disabled={actionLoading}
              >
                <CheckCircle className="w-5 h-5" /> {actionLoading ? 'Processing...' : 'Approve Application'}
              </button>
            </>
          ) : (
            <div className={`w-full py-2.5 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 ${
              application.status === 'approved' 
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
            }`}>
              {application.status === 'approved' ? (
                <><CheckCircle className="w-5 h-5" /> Application Approved</>
              ) : (
                <><XCircle className="w-5 h-5" /> Application Rejected</>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>,
    document.body
  );
};

export default ApplicationModal;
