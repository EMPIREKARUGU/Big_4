import { useRef, useCallback } from 'react';

/**
 * OTPInput - 6-digit OTP input with auto-advance, backspace, and paste support
 *
 * Props:
 *   value    : string[] - array of 6 digit strings e.g. ['1','2','','','','']
 *   onChange : (newValue: string[]) => void
 *   error    : boolean - triggers shake animation + red border
 *   disabled : boolean
 */
export default function OTPInput({ value, onChange, error = false, disabled = false }) {
  const inputRefs = useRef([]);

  const handleChange = useCallback((index, e) => {
    const digit = e.target.value.replace(/\D/g, '').slice(-1);
    const newOtp = [...value];
    newOtp[index] = digit;
    onChange(newOtp);
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }, [value, onChange]);

  const handleKeyDown = useCallback((index, e) => {
    if (e.key === 'Backspace') {
      const newOtp = [...value];
      if (newOtp[index]) {
        newOtp[index] = '';
        onChange(newOtp);
      } else if (index > 0) {
        newOtp[index - 1] = '';
        onChange(newOtp);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }, [value, onChange]);

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const newOtp = [...value];
    pasted.split('').forEach((digit, i) => {
      if (i < 6) newOtp[i] = digit;
    });
    onChange(newOtp);
    const focusIndex = Math.min(pasted.length, 5);
    inputRefs.current[focusIndex]?.focus();
  }, [value, onChange]);

  return (
    <div
      className={`flex gap-3 justify-center ${error ? 'animate-shake' : ''}`}
      onPaste={handlePaste}
    >
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(el) => (inputRefs.current[index] = el)}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          disabled={disabled}
          className={`
            w-12 h-14 text-center text-xl font-bold rounded-xl border-2 outline-none
            transition-all duration-200 bg-white
            ${error
              ? 'border-red-400 bg-red-50 text-red-600'
              : digit
              ? 'border-blue-600 bg-blue-50 text-blue-900'
              : 'border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-blue-50'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-text'}
            shadow-sm
          `}
          aria-label={`OTP digit ${index + 1}`}
        />
      ))}
    </div>
  );
}