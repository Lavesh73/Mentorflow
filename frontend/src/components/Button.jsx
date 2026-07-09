import { motion } from 'framer-motion';
import LoadingSpinner from './LoadingSpinner';

const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon = null,
  onClick,
  className = '',
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-950 disabled:opacity-50 disabled:cursor-not-allowed';

  const variantClasses = {
    primary:
      'gradient-primary text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:brightness-110 active:brightness-95',
    secondary:
      'glass text-slate-800 dark:text-slate-200 hover:bg-slate-900/10 dark:bg-white/10 active:bg-slate-900/5 dark:bg-white/5',
    outline:
      'border border-primary-500/50 text-primary-400 hover:bg-primary-500/10 active:bg-primary-500/5',
    ghost:
      'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:bg-white/5 hover:text-white active:bg-slate-900/3 dark:bg-white/3',
    danger:
      'bg-danger-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/25',
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-5 py-2.5 text-sm gap-2',
    lg: 'px-7 py-3.5 text-base gap-2.5',
  };

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={!disabled && !loading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <LoadingSpinner size="sm" />
          <span>Please wait...</span>
        </>
      ) : (
        <>
          {Icon && <Icon className="w-4 h-4" />}
          {children}
        </>
      )}
    </motion.button>
  );
};

export default Button;
