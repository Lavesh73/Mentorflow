import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, Upload, CheckCircle2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { getLocation } from '../utils/getLocation';
import { safeDate, formatDate } from '../utils/date';
import LocationDisplay from './LocationDisplay';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const DailyRecordTab = ({ internship, isMentor }) => {
  const role = isMentor ? 'mentor' : 'student';
  const [records, setRecords] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Modals
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);

  const fetchRecords = useCallback(async () => {
    try {
      const res = await api.get(`/records/${internship._id}`);
      setRecords(res.data.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load daily records');
    }
  }, [internship?._id]);

  useEffect(() => {
    if (internship?._id) {
      fetchRecords();
    }
  }, [internship, fetchRecords]);

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  const getRecordForDay = (date) => {
    return records?.find((r) => { const sd = safeDate(r.date); return sd && isSameDay(sd, date); });
  };

  const handleDayClick = (date) => {
    const record = getRecordForDay(date);
    if (record) {
      setViewRecord(record);
    } else if (role === 'student' && isToday(date)) {
      setShowSubmitModal(true);
    } else if (role === 'student' && date < new Date()) {
      toast.error("You can only submit records for today!");
    }
  };

  const exportPDF = () => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`Daily Records Report`, 14, 22);
    doc.setFontSize(12);
    doc.text(`Internship: ${internship.title || 'N/A'}`, 14, 30);
    
    const tableColumn = ["Date", "Content"];
    const tableRows = [];

    records.forEach(record => {
      const recordData = [
        safeDate(record.date) ? format(safeDate(record.date), 'MMM d, yyyy') : 'N/A',
        record.content || 'Attached files only'
      ];
      tableRows.push(recordData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 40,
    });

    doc.save(`Daily_Records.pdf`);
  };

  return (
    <div className="flex flex-col gap-6">
      {!internship ? (
        <div className="empty-state">Select an internship to view records.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Section */}
          <div className="lg:col-span-2 glass-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <CalendarIcon className="text-primary-400 w-5 h-5" />
                {format(currentDate, 'MMMM yyyy')}
              </h3>
              <div className="flex gap-2">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
                >
                  &larr; Prev
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
                >
                  Next &rarr;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center text-xs font-semibold text-slate-600 dark:text-slate-400 py-2 uppercase">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {/* Padding for first day of month */}
              {Array.from({ length: startOfMonth(currentDate).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} className="p-2" />
              ))}

              {daysInMonth.map((date, i) => {
                const record = getRecordForDay(date);
                const today = isToday(date);
                const hasRecord = !!record;
                const isFuture = date > new Date();

                return (
                  <motion.div
                    key={i}
                    whileHover={!isFuture ? { scale: 1.05 } : {}}
                    whileTap={!isFuture ? { scale: 0.95 } : {}}
                    onClick={() => !isFuture && handleDayClick(date)}
                    className={`aspect-square flex flex-col items-center justify-center rounded-xl relative border cursor-pointer transition-all ${
                      hasRecord
                        ? 'bg-green-500/10 border-green-500/30 text-green-400'
                        : today && role === 'student'
                        ? 'bg-primary-500/20 border-primary-500/50 text-slate-900 dark:text-white shadow-[0_0_15px_rgba(59,130,246,0.3)]'
                        : isFuture
                        ? 'bg-slate-100/30 dark:bg-slate-900/30 border-transparent text-slate-600 cursor-not-allowed'
                        : 'bg-slate-900/50 dark:bg-white/50 dark:bg-slate-800/50 border-slate-900/5 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:border-slate-900/20 dark:border-white/20 hover:bg-slate-700/50'
                    }`}
                  >
                    <span className={`text-sm font-medium ${today ? 'font-bold text-lg' : ''}`}>
                      {format(date, 'd')}
                    </span>
                    {hasRecord && (
                      <CheckCircle2 className="w-5 h-5 mt-1 text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Action / Today Section */}
          <div className="glass-card p-6 flex flex-col justify-center items-center text-center">
            <CalendarIcon className="w-16 h-16 text-primary-400 mb-4 opacity-50" />
            <h3 className="text-xl font-bold mb-2">Daily Progress</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
              {role === 'student'
                ? "Keep track of your internship journey. Submit your daily progress here."
                : "Monitor your student's daily progress and activity history."}
            </p>

            {role === 'student' && (
              <button
                className={`btn ${getRecordForDay(new Date()) ? 'btn-secondary' : 'btn-primary'} w-full mb-3`}
                onClick={() => {
                  if (getRecordForDay(new Date())) {
                    setViewRecord(getRecordForDay(new Date()));
                  } else {
                    setShowSubmitModal(true);
                  }
                }}
              >
                {getRecordForDay(new Date()) ? 'View Today\'s Record' : 'Submit Today\'s Record'}
              </button>
            )}

            <button
              className="btn btn-secondary w-full flex items-center justify-center gap-2"
              onClick={exportPDF}
            >
              📄 Export as PDF
            </button>
          </div>
        </div>
      )}

      {/* View Record Modal */}
      {createPortal(
        <AnimatePresence>
          {viewRecord && (
            <motion.div 
              key="view-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="modal-overlay" 
              onClick={() => setViewRecord(null)}
            >
              <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6 border-b border-slate-900/10 dark:border-white/10 pb-4">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <CheckCircle2 className="text-green-400 w-6 h-6" />
                  Record for {safeDate(viewRecord.date) ? format(safeDate(viewRecord.date), 'MMMM d, yyyy') : 'N/A'}
                </h3>
                <button className="text-slate-600 dark:text-slate-400 hover:text-white" onClick={() => setViewRecord(null)}>
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {viewRecord.content && (
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                    <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewRecord.content}</p>
                  </div>
                )}

                {viewRecord.attachments?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Attachments</h4>
                    <div className="flex flex-col gap-2">
                      {viewRecord.attachments?.map((file, i) => (
                        <a
                          key={i}
                          href={`${API_BASE}${file.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 bg-slate-100 dark:bg-slate-900 p-3 rounded-lg border border-slate-900/10 dark:border-white/10 hover:border-primary-500/50 transition-colors"
                        >
                          <div className="bg-primary-500/20 p-2 rounded-md">
                            <Upload className="w-4 h-4 text-primary-400" />
                          </div>
                          <span className="text-sm text-slate-800 dark:text-slate-200 truncate">{file.filename}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                
                {viewRecord.location?.latitude && viewRecord.location?.longitude && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
                    <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Location</h4>
                    <LocationDisplay latitude={viewRecord.location.latitude} longitude={viewRecord.location.longitude} />
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Submit Record Modal */}
      {createPortal(
        <AnimatePresence>
          {showSubmitModal && (
            <SubmitRecordModal
            internshipId={internship._id}
            onClose={() => setShowSubmitModal(false)}
            onSuccess={() => {
              setShowSubmitModal(false);
              fetchRecords();
              toast.success('Daily record submitted!');
            }}
          />
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

const SubmitRecordModal = ({ internshipId, onClose, onSuccess }) => {
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && files.length === 0) {
      toast.error('Please provide some text or attach a file.');
      return;
    }

    setSubmitting(true);
    try {
      let location;
      try {
        location = await getLocation();
      } catch (locErr) {
        toast.error(locErr.message || "Location is required to submit daily records.");
        setSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append('internshipId', internshipId);
      formData.append('date', new Date().toISOString());
      formData.append('content', content);
      formData.append('latitude', location.latitude);
      formData.append('longitude', location.longitude);
      
      files.forEach((f) => {
        formData.append('files', f);
      });

      await api.post('/records', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess();
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit record');
      setSubmitting(false);
    }
  };

  return (
    <motion.div 
      key="submit-modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="modal-overlay" 
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold">Submit Today's Record</h3>
          <button className="text-slate-600 dark:text-slate-400 hover:text-white" onClick={onClose}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              What did you work on today?
            </label>
            <textarea
              className="input w-full h-32 resize-none"
              placeholder="Describe your progress, challenges, or learnings..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Attach Proof (Optional)
            </label>
            <input
              type="file"
              multiple
              className="input w-full p-2"
              onChange={(e) => setFiles(Array.from(e.target.files))}
            />
            <p className="text-xs text-slate-500 mt-1">
              You can upload images, videos, audio, or documents.
            </p>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Record'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default DailyRecordTab;
