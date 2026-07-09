import { motion } from 'framer-motion';

const Card = ({
  children,
  className = '',
  hover = false,
  glow = false,
  padding = 'md',
  animate = true,
  ...props
}) => {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
    xl: 'p-10',
  };

  const Component = animate ? motion.div : 'div';

  const animationProps = animate
    ? {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, ease: 'easeOut' },
      }
    : {};

  return (
    <Component
      className={`
        glass rounded-2xl
        ${paddingClasses[padding]}
        ${hover ? 'hover:bg-slate-900/8 dark:bg-white/8 transition-all duration-300 cursor-pointer' : ''}
        ${glow ? 'glow-sm' : ''}
        ${className}
      `}
      {...animationProps}
      {...props}
    >
      {children}
    </Component>
  );
};

export default Card;
