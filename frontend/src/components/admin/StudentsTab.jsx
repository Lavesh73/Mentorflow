import { motion } from 'framer-motion';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
import { formatDate, safeDate } from '../../utils/date';

const StudentsTab = ({ allStudents, studentsLoading, sortBy, setSortBy, setDeleteModal }) => {
  // removed local formatDate

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="admin-toolbar flex justify-between items-center mb-6">
        <h2 className="text-slate-900 dark:text-white text-lg font-bold m-0">
          All Students ({allStudents.length})
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">Sort by:</span>
          <select
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-primary-500 transition-all text-sm"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="latest">Latest Added</option>
            <option value="alpha">A → Z</option>
            <option value="alpha-desc">Z → A</option>
          </select>
        </div>
      </div>

      {studentsLoading ? (
        <div className="empty-state">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
            <p className="text-slate-400">Loading students...</p>
          </div>
        </div>
      ) : allStudents.length === 0 ? (
        <div className="empty-state">
          <div className="text-5xl mb-2">👨‍🎓</div>
          <p>No students found in the system.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-white/10 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Mentor</th>
                  <th className="px-5 py-4">Internship Duration</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {allStudents?.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 font-bold flex items-center justify-center overflow-hidden border border-primary-500/20 shadow-sm">
                          {student.profilePicture ? (
                            <img src={`${API_BASE}${student.profilePicture}`} alt={student.name} className="w-full h-full object-cover" />
                          ) : (
                            student.name?.charAt(0).toUpperCase()
                          )}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-slate-200">{student.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">{student.email}</td>
                    <td className="px-5 py-4">
                      {student.mentors.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {student.mentors?.map((m, i) => (
                            <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50 whitespace-nowrap w-max">
                              {m.mentorName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {student.mentors.length > 0 ? (
                        <div className="flex flex-col gap-2">
                          {student.mentors?.map((m, i) => {
                            if (!m.startDate || !m.endDate) return <span key={i}>—</span>;
                            const start = safeDate(m.startDate);
                            const end = safeDate(m.endDate);
                            if (!start || !end) return <span key={i}>—</span>;
                            const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
                            return (
                              <div key={i} className="flex flex-col gap-0.5">
                                <span className="text-slate-700 dark:text-slate-300 font-medium">
                                  {formatDate(m.startDate)} — {formatDate(m.endDate)}
                                </span>
                                <span className="text-[10px] uppercase tracking-wider font-semibold text-primary-600 dark:text-primary-400">{days} days</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`meta-tag ${student.status}`}>{student.status}</span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Remove Student"
                        onClick={() => setDeleteModal(student)}
                      >
                        🗑️
                      </button>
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

export default StudentsTab;
