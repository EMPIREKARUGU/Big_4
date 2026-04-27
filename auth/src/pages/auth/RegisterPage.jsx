import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Loader2, CheckCircle, User, Mail, FileText, Eye } from 'lucide-react';
import StepIndicator from '../../components/auth/StepIndicator';
import OTPInput from '../../components/auth/OTPInput';
import EmailInput, { isValidEmail } from '../../components/auth/EmailInput';
import FileUpload from '../../components/auth/FileUpload';
import { sendEmailOTP, verifyEmailOTP, register } from '../../services/authService';
import { useOTP } from '../../hooks/useOTP';

const STEPS = ['Personal', 'Email', 'Documents', 'Review'];

const INITIAL_FORM = {
  fullName: '',
  idNumber: '',
  email: '',
  otp: ['', '', '', '', '', ''],
  emailVerified: false,
  idFront: null,
  idBack: null,
  selfie: null,
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { timer, canResend, startTimer, formatTime } = useOTP(60);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [otpError, setOtpError] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const setField = useCallback((key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  // ── Step 1 Validation ───────────────────────────────────────────────────────
  const validateStep1 = () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Full name is required.';
    else if (form.fullName.trim().length < 3) errs.fullName = 'Enter your complete full name.';
    if (!form.idNumber.trim()) errs.idNumber = 'ID number is required.';
    else if (!/^\d{7,8}$/.test(form.idNumber.trim())) errs.idNumber = 'Enter a valid Kenyan ID number (7-8 digits).';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Step 2: Send OTP to email ───────────────────────────────────────────────
  const handleSendOTP = useCallback(async () => {
    setErrors({});
    if (!form.email) return setErrors({ email: 'Please enter your email address.' });
    if (!isValidEmail(form.email)) return setErrors({ email: 'Enter a valid email address.' });

    setLoading(true);
    try {
      await sendEmailOTP(form.email.trim());
      startTimer();
      setOtpSent(true);
    } catch (err) {
      setErrors({ email: err?.response?.data?.message || 'Failed to send code. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, [form.email, startTimer]);

  // ── Step 2: Verify OTP ──────────────────────────────────────────────────────
  const handleVerifyOTP = useCallback(async () => {
    setOtpError(false);
    setErrors({});
    const otpString = form.otp.join('');
    if (otpString.length < 6) return setErrors({ otp: 'Enter the complete 6-digit code.' });

    setLoading(true);
    try {
      console.log('Verifying OTP:', form.email, otpString);
      await verifyEmailOTP(form.email, otpString);
      console.log('OTP verification successful');
      setField('emailVerified', true);
    } catch (err) {
      console.error('OTP verification failed:', err?.response?.data, err?.message);
      setOtpError(true);
      setErrors({ otp: err?.response?.data?.message || 'Invalid code. Please check and try again.' });
      setField('otp', ['', '', '', '', '', '']);
    } finally {
      setLoading(false);
    }
  }, [form.otp, form.email, setField]);

  // ── Step 3 Validation ───────────────────────────────────────────────────────
  const validateStep3 = () => {
    const errs = {};
    if (!form.idFront) errs.idFront = 'ID front photo is required.';
    if (!form.idBack) errs.idBack = 'ID back photo is required.';
    if (!form.selfie) errs.selfie = 'Selfie photo is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Final Submit ────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('full_name', form.fullName);
      fd.append('id_number', form.idNumber);
      fd.append('email', form.email);
      fd.append('otp', form.otp.join(''));
      fd.append('id_front', form.idFront);
      fd.append('id_back', form.idBack);
      fd.append('selfie', form.selfie);
      
      console.log('Submitting registration with:', {
        full_name: form.fullName,
        id_number: form.idNumber,
        email: form.email,
        otp: form.otp.join(''),
        files: { id_front: form.idFront?.name, id_back: form.idBack?.name, selfie: form.selfie?.name }
      });
      
      await register(fd);
      setSubmitSuccess(true);
    } catch (err) {
      console.error('Registration failed:', err?.response?.data, err?.message);
      setErrors({ submit: err?.response?.data?.message || 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, [form]);

  // ── Navigation ──────────────────────────────────────────────────────────────
  const goNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !form.emailVerified) return setErrors({ otp: 'Please verify your email first.' });
    if (step === 3 && !validateStep3()) return;
    if (step === 4) { handleSubmit(); return; }
    setStep((s) => s + 1);
  };

  const goBack = () => {
    if (step === 1) navigate('/login');
    else setStep((s) => s - 1);
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0f2554] via-[#1B3A6B] to-[#0d1f40] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 text-center max-w-sm w-full shadow-2xl">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="text-green-500" size={40} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
          <p className="text-gray-500 text-sm mb-6">
            Your account is under review. We'll notify you via email within 24 hours.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f2554] via-[#1B3A6B] to-[#0d1f40] flex flex-col">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-40 -left-10 w-40 h-40 bg-green-400/10 rounded-full blur-2xl" />
      </div>

      {/* Header */}
      <div className="relative z-10 px-6 pt-14 pb-8">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={goBack}
            className="bg-white/10 hover:bg-white/20 rounded-xl p-2 transition-colors"
          >
            <ArrowLeft className="text-white" size={18} />
          </button>
          <div>
            <h1 className="text-white text-xl font-bold">Create Account</h1>
            <p className="text-white/50 text-xs">Step {step} of {STEPS.length}</p>
          </div>
        </div>
        <StepIndicator steps={STEPS} currentStep={step} />
      </div>

      {/* White card */}
      <div className="relative z-10 flex-1 bg-white rounded-t-[2rem] px-6 pt-8 pb-10 shadow-2xl overflow-y-auto">

        {/* ── STEP 1: Personal Info ── */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <User size={16} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Personal Details</h3>
                <p className="text-xs text-gray-400">As shown on your National ID</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                placeholder="e.g. John Kamau Mwangi"
                className={`w-full px-4 py-3.5 rounded-xl border-2 text-gray-900 text-base outline-none transition-colors bg-white placeholder:text-gray-400 ${errors.fullName ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-500'}`}
              />
              {errors.fullName && <p className="mt-1.5 text-xs text-red-500">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">National ID Number</label>
              <input
                type="text"
                inputMode="numeric"
                value={form.idNumber}
                onChange={(e) => setField('idNumber', e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 12345678"
                maxLength={8}
                className={`w-full px-4 py-3.5 rounded-xl border-2 text-gray-900 text-base outline-none transition-colors bg-white placeholder:text-gray-400 ${errors.idNumber ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-500'}`}
              />
              {errors.idNumber && <p className="mt-1.5 text-xs text-red-500">{errors.idNumber}</p>}
              <p className="mt-1 text-xs text-gray-400">This must match your physical ID card exactly.</p>
            </div>
          </div>
        )}

        {/* ── STEP 2: Email Verification ── */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Mail size={16} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Email Verification</h3>
                <p className="text-xs text-gray-400">Verify your email address</p>
              </div>
            </div>

            {/* Email input */}
            {!form.emailVerified && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
                <EmailInput
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  error={errors.email}
                  disabled={otpSent || loading}
                />
                {otpSent && (
                  <button
                    onClick={() => { setOtpSent(false); setField('otp', ['', '', '', '', '', '']); }}
                    className="mt-1.5 text-xs text-blue-600 hover:underline"
                  >
                    Change email
                  </button>
                )}
              </div>
            )}

            {/* Verified badge */}
            {form.emailVerified && (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-3">
                <CheckCircle className="text-green-500 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-green-800">Email verified!</p>
                  <p className="text-xs text-green-600">{form.email}</p>
                </div>
              </div>
            )}

            {/* Send OTP button */}
            {!otpSent && !form.emailVerified && (
              <button
                onClick={handleSendOTP}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : 'Send Verification Code'}
              </button>
            )}

            {/* OTP input */}
            {otpSent && !form.emailVerified && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500 text-center">
                  Enter the code sent to <span className="font-semibold text-gray-800">{form.email}</span>
                </p>
                <OTPInput
                  value={form.otp}
                  onChange={(v) => { setField('otp', v); setOtpError(false); }}
                  error={otpError}
                  disabled={loading}
                />
                {errors.otp && <p className="text-xs text-red-500 text-center">{errors.otp}</p>}

                <p className="text-center text-xs text-gray-400">
                  Check your spam folder if you don't see the email.
                </p>

                <div className="text-center text-sm">
                  {canResend ? (
                    <button onClick={handleSendOTP} className="text-blue-600 font-semibold hover:underline">
                      Resend code
                    </button>
                  ) : (
                    <span className="text-gray-400">
                      Resend in <span className="text-blue-600 font-semibold">{formatTime(timer)}</span>
                    </span>
                  )}
                </div>

                <button
                  onClick={handleVerifyOTP}
                  disabled={loading || form.otp.join('').length < 6}
                  className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 size={16} className="animate-spin" /> Verifying...</> : 'Verify Email'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 3: Documents ── */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText size={16} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Upload Documents</h3>
                <p className="text-xs text-gray-400">Clear photos required for verification</p>
              </div>
            </div>

            <FileUpload
              label="National ID — Front Side"
              icon="id"
              hint="Show the side with your photo and name clearly"
              file={form.idFront}
              onChange={(f) => setField('idFront', f)}
              error={errors.idFront}
            />
            <FileUpload
              label="National ID — Back Side"
              icon="id"
              hint="Show the side with the serial number and barcode"
              file={form.idBack}
              onChange={(f) => setField('idBack', f)}
              error={errors.idBack}
            />
            <FileUpload
              label="Selfie Photo"
              icon="selfie"
              hint="Take a clear photo of your face in good lighting"
              file={form.selfie}
              onChange={(f) => setField('selfie', f)}
              error={errors.selfie}
            />

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
              ⚠️ Ensure photos are clear and not blurry. All information must be readable.
            </div>
          </div>
        )}

        {/* ── STEP 4: Review ── */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Eye size={16} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Review & Submit</h3>
                <p className="text-xs text-gray-400">Check your details before submitting</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              {[
                { label: 'Full Name', value: form.fullName },
                { label: 'ID Number', value: form.idNumber },
                { label: 'Email', value: form.email },
                { label: 'Email Status', value: form.emailVerified ? '✓ Verified' : 'Not verified' },
                { label: 'ID Front', value: form.idFront?.name || '—' },
                { label: 'ID Back', value: form.idBack?.name || '—' },
                { label: 'Selfie', value: form.selfie?.name || '—' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-start gap-4">
                  <span className="text-sm text-gray-500 shrink-0">{label}</span>
                  <span className="text-sm font-semibold text-gray-900 text-right truncate max-w-[60%]">{value}</span>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
              By submitting, you agree to our Terms & Conditions and consent to identity verification.
            </div>

            {errors.submit && (
              <p className="text-sm text-red-500 text-center">{errors.submit}</p>
            )}
          </div>
        )}

        {/* ── Continue / Submit button ── */}
        <button
          onClick={goNext}
          disabled={loading || (step === 2 && !form.emailVerified)}
          className="
            mt-8 w-full py-4 rounded-xl font-bold text-white text-base
            bg-gradient-to-r from-blue-700 to-blue-600
            hover:from-blue-800 hover:to-blue-700
            active:scale-[0.98] transition-all duration-150
            shadow-lg shadow-blue-200
            disabled:opacity-50 disabled:cursor-not-allowed
            flex items-center justify-center gap-2
          "
        >
          {loading ? (
            <><Loader2 size={18} className="animate-spin" /> Please wait...</>
          ) : step === 4 ? (
            'Submit Application'
          ) : (
            'Continue'
          )}
        </button>

        {/* Security badge */}
        <div className="mt-6 flex items-center justify-center gap-2 text-gray-400">
          <Shield size={13} />
          <span className="text-xs">Your data is encrypted and protected</span>
        </div>
      </div>
    </div>
  );
}