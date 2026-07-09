import { motion } from 'framer-motion';

const AdminStats = ({ totalMentors, totalStudents, activeInternships, setActiveTab }) => {
  return (
    <div className="admin-stats gap-4 grid grid-cols-1 md:grid-cols-3 mb-8">
      <motion.div
        className="admin-stat-card cursor-pointer group"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setActiveTab('mentors')}
      >
        <div className="admin-stat-icon purple">👨‍🏫</div>
        <div>
          <div className="admin-stat-value group-hover:text-primary-500 transition-colors">{totalMentors}</div>
          <div className="admin-stat-label">Total Mentors</div>
        </div>
      </motion.div>
      
      <motion.div
        className="admin-stat-card cursor-pointer group"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setActiveTab('students')}
      >
        <div className="admin-stat-icon blue">👨‍🎓</div>
        <div>
          <div className="admin-stat-value group-hover:text-blue-500 transition-colors">{totalStudents}</div>
          <div className="admin-stat-label">Total Students</div>
        </div>
      </motion.div>
      
      <motion.div
        className="admin-stat-card cursor-pointer group"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setActiveTab('internships')}
      >
        <div className="admin-stat-icon green">📋</div>
        <div>
          <div className="admin-stat-value group-hover:text-green-500 transition-colors">{activeInternships}</div>
          <div className="admin-stat-label">Active Internships</div>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminStats;
