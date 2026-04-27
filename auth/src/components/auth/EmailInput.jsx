import { forwardRef } from 'react';
import { Mail } from 'lucide-react';

const EmailInput = forwardRef(function EmailInput(
  { value, onChange, error, disabled = false, placeholder = 'you@example.com', onKeyDown, ...rest },
  ref
) {
  return (
    <div className="w-full">
      <div className={`
        flex items-center rounded-xl border-2 bg-white overflow-hidden
        transition-all duration-200 shadow-sm
        ${error ? 'border-red-400' : 'border-gray-200 focus-within:border-blue-500'}
        ${disabled ? 'opacity-60 bg-gray-50' : ''}
      `}>
        <div className="px-3 py-3.5 border-r border-gray-200 bg-gray-50 shrink-0">
          <Mail size={18} className={error ? 'text-red-400' : 'text-gray-400'} />
        </div>
        <input
          ref={ref}
          type="email"
          inputMode="email"
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="email"
          className="flex-1 px-3 py-3.5 text-gray-900 text-base bg-transparent outline-none placeholder:text-gray-400 font-medium"
          aria-label="Email address"
          {...rest}
        />
        {value && !error && isValidEmail(value) && (
          <div className="px-3">
            <span className="text-green-500 text-lg">✓</span>
          </div>
        )}
      </div>
      {error && (
        <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
          <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
});

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default EmailInput;