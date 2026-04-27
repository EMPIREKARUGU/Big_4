import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Loader2, Mail } from 'lucide-react';
import OTPInput from '../../components/auth/OTPInput';
import EmailInput, { isValidEmail } from '../../components/auth/EmailInput';
import { useOTP } from '../../hooks/useOTP';
import { sendEmailOTP, login } from '../../services/authService';

export default function LoginPage() {
  const navigate = useNavigate();
  const { timer, canResend, startTimer, formatTime } = useOTP(60);

  // Screen: 'email' | 'otp'
  const [screen, setScreen] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [emailError, setEmailError] = useState('');

  // ── Screen 1: Send OTP to email ─────────────────────────────────────────────
  const handleSendOTP = useCallback(async () => {
    setEmailError('');
    if (!email.trim()) return setEmailError('Please enter your email address.');
    if (!isValidEmail(email)) return setEmailError('Enter a valid email address (e.g. john@gmail.com).');

    setLoading(true);
    try {
      await sendEmailOTP(email.trim());
      startTimer();
      setScreen('otp');
    } catch (err) {
      setEmailError(err?.response?.data?.message || 'Failed to send code. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [email, startTimer]);

  // ── Screen 2: Verify OTP & Login ─────────────────────────────────────────────
  const handleVerifyOTP = useCallback(async () => {
    setError('');
    setOtpError(false);
    const otpString = otp.join('');
    if (otpString.length < 6) return setError('Please enter the complete 6-digit code.');

    setLoading(true);
    try {
      await login(email.trim(), otpString);
      navigate('/dashboard');
    } catch (err) {
      setOtpError(true);
      setError(err?.response?.data?.message || 'Invalid code. Please check and try again.');
      setOtp(['', '', '', '', '', '']);
    } finally {
      setLoading(false);
    }
  }, [otp, email, navigate]);

  // ── Resend OTP ───────────────────────────────────────────────────────────────
  const handleResend = useCallback(async () => {
    if (!canResend) return;
    setError('');
    setOtpError(false);
    setOtp(['', '', '', '', '', '']);
    setLoading(true);
    try {
      await sendEmailOTP(email.trim());
      startTimer();
    } catch {
      setError('Failed to resend code. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canResend, email, startTimer]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f2554] via-[#1B3A6B] to-[#0d1f40] flex flex-col">
      {/* Background decorative glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-40 -left-10 w-40 h-40 bg-green-400/10 rounded-full blur-2xl" />
      </div>

      {/* Header */}
      <div className="relative z-10 px-6 pt-14 pb-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-white/10 rounded-xl p-2">
            <Shield className="text-green-400" size={22} />
          </div>
          <div>
            <h1 className="text-white text-xl font-bold tracking-tight">Boda Lend</h1>
            <p className="text-white/50 text-xs">Trusted loans for boda riders</p>
          </div>
        </div>

        <h2 className="text-white text-3xl font-extrabold tracking-tight leading-tight">
          {screen === 'email' ? 'Welcome back 👋' : 'Check your\nemail 📧'}
        </h2>
        <p className="text-white/60 text-sm mt-2">
          {screen === 'email'
            ? 'Enter your email address to receive a verification code.'
            : `We sent a 6-digit code to ${email}`}
        </p>
      </div>

      {/* White card */}
      <div className="relative z-10 flex-1 bg-white rounded-t-[2rem] px-6 pt-8 pb-10 shadow-2xl">

        {/* Back button on OTP screen */}
        {screen === 'otp' && (
          <button
            onClick={() => {
              setScreen('email');
              setOtp(['', '', '', '', '', '']);
              setError('');
              setOtpError(false);
            }}
            className="flex items-center gap-1.5 text-gray-500 text-sm mb-6 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft size={16} />
            Change email
          </button>
        )}

        {/* ── Email screen ── */}
        {screen === 'email' && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <EmailInput
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailError(''); }}
                error={emailError}
                disabled={loading}
                onKeyDown={(e) => e.key === 'Enter' && handleSendOTP()}
              />
            </div>

            <button
              onClick={handleSendOTP}
              disabled={loading}
              className="
                w-full py-4 rounded-xl font-bold text-white text-base
                bg-gradient-to-r from-blue-700 to-blue-600
                hover:from-blue-800 hover:to-blue-700
                active:scale-[0.98] transition-all duration-150
                shadow-lg shadow-blue-200
                disabled:opacity-70 disabled:cursor-not-allowed
                flex items-center justify-center gap-2
              "
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Sending code...</>
              ) : (
                <>
                  <Mail size={16} />
                  Send Verification Code
                </>
              )}
            </button>

            <div className="text-center">
              <span className="text-sm text-gray-500">Don't have an account? </span>
              <button
                onClick={() => navigate('/register')}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* ── OTP screen ── */}
        {screen === 'otp' && (
          <div className="space-y-6">
            {/* Email confirmed badge */}
            <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-3">
              <Mail size={16} className="text-green-500 shrink-0" />
              <div>
                <p className="text-xs text-green-700 font-semibold">Code sent to your email</p>
                <p className="text-xs text-green-600">{email}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-4 text-center">
                Enter verification code
              </label>
              <OTPInput
                value={otp}
                onChange={(newOtp) => { setOtp(newOtp); setOtpError(false); setError(''); }}
                error={otpError}
                disabled={loading}
              />
            </div>

            {/* Error message */}
            {error && (
              <p className="text-center text-sm text-red-500 font-medium">{error}</p>
            )}

            {/* Timer / Resend */}
            <div className="text-center text-sm">
              {canResend ? (
                <button
                  onClick={handleResend}
                  disabled={loading}
                  className="text-blue-600 font-semibold hover:underline disabled:opacity-50"
                >
                  Resend code
                </button>
              ) : (
                <span className="text-gray-400">
                  Resend code in{' '}
                  <span className="text-blue-600 font-semibold tabular-nums">
                    {formatTime(timer)}
                  </span>
                </span>
              )}
            </div>

            <p className="text-center text-xs text-gray-400">
              Check your spam folder if you don't see the email.
            </p>

            <button
              onClick={handleVerifyOTP}
              disabled={loading || otp.join('').length < 6}
              className="
                w-full py-4 rounded-xl font-bold text-white text-base
                bg-gradient-to-r from-blue-700 to-blue-600
                hover:from-blue-800 hover:to-blue-700
                active:scale-[0.98] transition-all duration-150
                shadow-lg shadow-blue-200
                disabled:opacity-50 disabled:cursor-not-allowed
                flex items-center justify-center gap-2
              "
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Verifying...</>
              ) : (
                'Verify & Login'
              )}
            </button>
          </div>
        )}

        {/* Security badge */}
        <div className="mt-10 flex items-center justify-center gap-2 text-gray-400">
          <Shield size={13} />
          <span className="text-xs">Secured with 256-bit SSL encryption</span>
        </div>
      </div>
    </div>
  );
}