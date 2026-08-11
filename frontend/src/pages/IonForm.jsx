import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, Send, Calendar, Printer, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Dock from '../components/Dock';

const IonForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [internships, setInternships] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    studentName: '',
    subject: '',
    university: '',
    titleOfReport: '',
    duration: '',
    semesterYear: '',
    startDate: '',
    endDate: '',
    recipient: 'HRD',
    signatureName: '',
    designation: 'Sc-E',
    department: 'MCDG/CDST',
  });

  useEffect(() => {
    if (user?.name && !formData.signatureName) {
      setFormData(prev => ({ ...prev, signatureName: user.name }));
    }
  }, [user?.name, formData.signatureName]);

  useEffect(() => {
    // Fetch mentor's internships
    const fetchInternships = async () => {
      try {
        const res = await api.get('/internships');
        setInternships(res.data.data.internships);
      } catch (err) {
        console.error('Failed to fetch internships:', err);
      }
    };
    
    if (user?.role === 'mentor') {
      fetchInternships();
    }
  }, [user?.role]);

  const handleStudentSelect = (e) => {
    const internshipId = e.target.value;
    
    if (!internshipId) {
      setFormData(prev => ({
        ...prev,
        studentName: '',
        subject: '',
        university: '',
        titleOfReport: '',
        startDate: '',
        endDate: '',
        duration: '',
      }));
      return;
    }
    
    const selected = internships.find(i => i._id === internshipId);
    if (selected) {
      setFormData(prev => ({
        ...prev,
        studentName: selected.student?.name || '',
        subject: selected.title || '',
        university: selected.student?.university || '', // if available
        titleOfReport: selected.title || '',
        startDate: selected.startDate ? selected.startDate.split('T')[0] : '',
        endDate: selected.endDate ? selected.endDate.split('T')[0] : '',
        duration: selected.durationDays ? `${Math.ceil(selected.durationDays / 30)} Months` : '',
      }));
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Validate dates
    if (new Date(formData.endDate) <= new Date(formData.startDate)) {
      toast.error('End date must be after start date');
      setLoading(false);
      return;
    }
    
    try {
      await api.post('/ion', formData);
      toast.success('ION form submitted successfully!');
      setIsSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit ION form');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'mentor') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="text-xl font-semibold text-slate-900 dark:text-white">
          Unauthorized Access
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard pb-32 pt-24 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <style type="text/css" media="print">
        {`
          @page { size: auto; margin: 0; }
          html, body { background: #ffffff !important; margin: 0; padding: 0; }
          nav, header, .print\\:hidden { display: none !important; }
          .dashboard { padding: 20mm !important; background: transparent !important; min-height: auto !important; }
          .glass-card { background: transparent !important; box-shadow: none !important; border: none !important; }
          div:not(.glass-card) { background: transparent !important; box-shadow: none !important; }
          * { -webkit-print-color-adjust: exact; color-adjust: exact; color: black !important; border-color: black !important; }
          table { border-collapse: collapse !important; border: 1px solid black !important; width: 100% !important; }
          tr, td { border: 1px solid black !important; background: transparent !important; padding: 6px !important; }
          input { background: transparent !important; border: none !important; margin: 0 !important; }
          input[type="date"]::-webkit-calendar-picker-indicator { display: none !important; -webkit-appearance: none; }
          .print\\:m-0 { margin: 0 !important; }
          .print\\:p-0 { padding: 0 !important; }
          .print\\:mb-4 { margin-bottom: 1rem !important; }
          .print\\:mt-4 { margin-top: 1rem !important; }
          .print\\:mt-8 { margin-top: 2rem !important; }
        `}
      </style>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        {/* Student Selection Dropdown (Only show before submit) */}
        {!isSubmitted && internships.length > 0 && (
          <div className="mb-6 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-white/10 print:hidden">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Auto-fill from Student/Internship:
            </label>
            <select 
              className="input w-full md:w-1/2 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              onChange={handleStudentSelect}
              defaultValue=""
            >
              <option value="" className="bg-white dark:bg-slate-900 text-slate-500">Select a student...</option>
              {internships?.map(intern => (
                <option key={intern._id} value={intern._id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {intern.student?.name} - {intern.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {isSubmitted && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800 flex items-center justify-between print:hidden">
            <div className="flex items-center gap-3 text-green-700 dark:text-green-400">
              <CheckCircle size={24} />
              <span className="font-medium">Form has been submitted to Admin successfully!</span>
            </div>
            <div className="flex gap-3">
              <button onClick={() => window.print()} className="btn bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 px-4 py-2">
                <Printer size={18} />
                Print to PDF
              </button>
              <button onClick={() => navigate('/mentor')} className="btn btn-primary px-4 py-2">
                Return to Dashboard
              </button>
            </div>
          </div>
        )}

        <div className="glass-card overflow-hidden bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-200 dark:border-white/10 rounded-2xl print:shadow-none print:border-none print:bg-transparent print:m-0 print:p-0">
          {/* Header */}
          <div className="bg-slate-100 dark:bg-slate-800 p-6 sm:p-10 border-b border-slate-200 dark:border-white/10 text-center relative print:bg-transparent print:border-none print:p-0 print:mb-4">
            <div className="absolute top-6 left-6 text-slate-400 print:hidden">
              <FileText size={32} />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight uppercase tracking-widest print:text-black">
              ION
            </h1>
            <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mt-2 print:text-black print:underline print:underline-offset-4">
              CDST / MCDG
            </h2>
            <div className="absolute top-6 right-6 text-slate-600 dark:text-slate-400 text-sm font-medium flex flex-col items-end print:top-0 print:right-0 print:text-black">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="print:hidden" />
                <span>Date: {new Date().toLocaleDateString('en-GB')}</span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 print:p-0">
            <div className="mb-8 print:mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 print:text-black">
                Subject: Issuing Project Training Certificate
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8 print:space-y-4">
              <div className="text-slate-700 dark:text-slate-300 flex flex-wrap items-center gap-2 leading-loose">
                <span>Following student undergone training from</span>
                <input
                  type="date"
                  name="startDate"
                  required
                  value={formData.startDate}
                  onChange={handleChange}
                  className="input px-3 py-1.5 min-w-[150px] inline-block"
                />
                <span>to</span>
                <input
                  type="date"
                  name="endDate"
                  required
                  value={formData.endDate}
                  onChange={handleChange}
                  className="input px-3 py-1.5 min-w-[150px] inline-block"
                />
                <span>under supervision of undersigned.</span>
              </div>

              {/* Table style form inputs */}
              <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-300 dark:border-slate-700">
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 w-1/3 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        Name
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="studentName"
                          required
                          value={formData.studentName}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="Enter student's full name"
                        />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 dark:border-slate-700">
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        Subject
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="subject"
                          required
                          value={formData.subject}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="Enter subject of training"
                        />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 dark:border-slate-700">
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        University
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="university"
                          required
                          value={formData.university}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="Enter university name"
                        />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 dark:border-slate-700">
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        Title of Report
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="titleOfReport"
                          required
                          value={formData.titleOfReport}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="Enter report title"
                        />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 dark:border-slate-700">
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        Duration
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="duration"
                          required
                          value={formData.duration}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="e.g. 6 Months"
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700">
                        Semester / Year
                      </td>
                      <td className="p-0">
                        <input
                          type="text"
                          name="semesterYear"
                          required
                          value={formData.semesterYear}
                          onChange={handleChange}
                          className="w-full h-full p-4 bg-transparent outline-none focus:bg-primary-50 dark:focus:bg-primary-900/20 text-slate-900 dark:text-white transition-colors"
                          placeholder="e.g. 8th Sem / 2024"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-8 pt-4 print:mt-4 print:pt-0">
                <p className="text-slate-700 dark:text-slate-300 mb-16 print:mb-4">
                  You are requested to provide the training certificate for the same.
                </p>
                
                <div className="flex justify-between items-end mt-12 print:mt-8">
                  <div className="text-slate-800 dark:text-slate-200">
                    <p className="mb-2">To,</p>
                    <input
                      type="text"
                      name="recipient"
                      value={formData.recipient}
                      onChange={handleChange}
                      className="ml-8 font-semibold bg-transparent outline-none border-b border-transparent focus:border-slate-300 dark:focus:border-slate-700 w-32 text-slate-900 dark:text-white transition-colors"
                    />
                  </div>
                  
                  <div className="text-right text-slate-800 dark:text-slate-200 flex flex-col items-end gap-1">
                    <div className="flex items-center justify-end font-semibold gap-1">
                      <span>(</span>
                      <input
                        type="text"
                        name="signatureName"
                        value={formData.signatureName}
                        onChange={handleChange}
                        className="bg-transparent text-right outline-none border-b border-transparent focus:border-slate-300 dark:focus:border-slate-700 w-48 text-slate-900 dark:text-white transition-colors"
                      />
                      <span>,</span>
                      <input
                        type="text"
                        name="designation"
                        value={formData.designation}
                        onChange={handleChange}
                        className="bg-transparent outline-none border-b border-transparent focus:border-slate-300 dark:focus:border-slate-700 w-16 text-slate-900 dark:text-white transition-colors"
                      />
                      <span>)</span>
                    </div>
                    <input
                      type="text"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      className="bg-transparent text-right outline-none border-b border-transparent focus:border-slate-300 dark:focus:border-slate-700 w-48 text-slate-900 dark:text-white transition-colors"
                    />
                  </div>
                </div>
              </div>

              {!isSubmitted && (
                <div className="mt-12 flex justify-end pt-6 border-t border-slate-200 dark:border-slate-700 gap-4 print:hidden">
                  <button
                    type="button"
                    onClick={() => navigate('/mentor')}
                    className="btn btn-secondary px-6 py-2.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary px-8 py-2.5 flex items-center gap-2"
                  >
                    {loading ? (
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <Send size={18} />
                        Submit to Admin
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </motion.div>

      <div className="print:hidden">
        <Dock activeTab="ion-form" setActiveTab={null} />
      </div>
    </div>
  );
};

export default IonForm;
