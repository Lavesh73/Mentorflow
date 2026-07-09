import { motion } from 'framer-motion';

const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <motion.div
        className={`${sizeClasses[size]} rounded-full border-2 border-primary-500/20 border-t-primary-500`}
        animate={{ rotate: 360 }}
        transition={{
          duration: 0.8,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
    </div>
  );
};

/**
 * Full-page loading spinner for initial app load.
 */
export const PageLoader = () => {
  return (
    <div className="fixed inset-0 bg-slate-50 dark:bg-surface-950 flex flex-col items-center justify-center gap-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col items-center gap-4"
      >
        <div className="text-2xl font-bold text-gradient">MentorFlow</div>
        <LoadingSpinner size="lg" />
        <p className="text-sm text-slate-600 dark:text-slate-400">Loading...</p>
      </motion.div>
    </div>
  );
};

export default LoadingSpinner;
