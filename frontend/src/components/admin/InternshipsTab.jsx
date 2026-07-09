import { motion } from 'framer-motion';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const InternshipsTab = ({ allStudents, studentsLoading }) => {
  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

  // Extract all internships from students array
  const allInternships = [];
  allStudents.forEach((student) => {
    if (student.mentors && student.mentors.length > 0) {
      student.mentors.forEach((m) => {
        allInternships.push({
          student,
          mentorName: m.mentorName,
          status: m.internshipStatus,
          startDate: m.startDate,
          endDate: m.endDate,
        });
      });
    }
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="admin-toolbar flex justify-between items-center mb-6">
        <h2 className="text-slate-900 dark:text-white text-lg font-bold m-0">
          All Internships ({allInternships.length})
        </h2>
      </div>

      {studentsLoading ? (
        <div className="empty-state">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
            <p className="text-slate-400">Loading internships...</p>
          </div>
        </div>
      ) : allInternships.length === 0 ? (
        <div className="empty-state">
          <div className="text-5xl mb-2">📋</div>
          <p>No internships found in the system.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-white/10 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Mentor</th>
                  <th className="px-5 py-4">Start Date</th>
                  <th className="px-5 py-4">End Date</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {allInternships.map((internship, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 font-bold flex items-center justify-center overflow-hidden">
                          {internship.student.profilePicture ? (
                            <img src={`${API_BASE}${internship.student.profilePicture}`} alt={internship.student.name} className="w-full h-full object-cover" />
                          ) : (
                            internship.student.name?.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-200 m-0 leading-none">{internship.student.name}</p>
                          <span className="text-xs text-slate-500">{internship.student.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50">
                        👨‍🏫 {internship.mentorName}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">
                      {formatDate(internship.startDate)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">
                      {formatDate(internship.endDate)}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`meta-tag ${internship.status}`}>{internship.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default InternshipsTab;
