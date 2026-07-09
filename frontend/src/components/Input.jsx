import { useState } from 'react';
import { HiEye, HiEyeOff } from 'react-icons/hi';

const Input = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  error = '',
  icon: Icon = null,
  required = false,
  disabled = false,
  autoComplete = '',
  className = '',
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Label */}
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
          {required && <span className="text-danger-500 ml-1">*</span>}
        </label>
      )}

      {/* Input wrapper */}
      <div className="relative">
        {/* Icon */}
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Icon className="w-4 h-4 text-slate-500" />
          </div>
        )}

        {/* Input field */}
        <input
          id={name}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          className={`
            w-full rounded-xl bg-surface-800/80 border text-sm text-slate-800 dark:text-slate-200 placeholder-slate-500
            transition-all duration-200 focus:outline-none
            ${Icon ? 'pl-10' : 'pl-4'}
            ${isPassword ? 'pr-11' : 'pr-4'}
            py-3
            ${
              error
                ? 'border-danger-500/50 focus:border-danger-500 focus:ring-1 focus:ring-danger-500/30'
                : 'border-slate-900/10 dark:border-white/10 focus:border-primary-500/50 focus:ring-1 focus:ring-primary-500/20'
            }
            hover:border-slate-900/20 dark:border-white/20
            disabled:opacity-50 disabled:cursor-not-allowed
          `}
          {...props}
        />

        {/* Password toggle */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            tabIndex={-1}
          >
            {showPassword ? (
              <HiEyeOff className="w-4 h-4" />
            ) : (
              <HiEye className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-xs text-danger-500 mt-1 flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
