import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
});

// Don't set default Content-Type — let axios auto-detect based on data type
// (JSON for objects, multipart/form-data for FormData, etc.)

// Attach JWT token to every request if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth Endpoints ────────────────────────────────────────────────────────────

/**
 * Send OTP to a phone number
 * @param {string} phone - normalized phone number (254...)
 */
export const sendOTP = (phone) =>
  API.post('/api/auth/send-otp/', { phone });

/**
 * Send OTP to an email address
 * @param {string} email - e.g. "john@gmail.com"
 */
export const sendEmailOTP = (email) =>
  API.post('/api/auth/send-otp/', { email });

/**
 * Verify OTP code sent to phone
 * @param {string} phone - normalized phone number
 * @param {string} otp - 6-digit string
 */
export const verifyOTP = (phone, otp) =>
  API.post('/api/auth/verify-otp/', { phone, otp });

/**
 * Verify OTP code sent to email
 * @param {string} email
 * @param {string} otp - 6-digit string
 */
export const verifyEmailOTP = (email, otp) =>
  API.post('/api/auth/verify-otp/', { email, otp });

/**
 * Login with email + OTP → returns JWT tokens
 * @param {string} email
 * @param {string} otp
 */
export const login = async (email, otp) => {
  const { data } = await API.post('/api/auth/login/', { email, otp });
  if (data.access) {
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
  }
  return data;
};

/**
 * Register a new user (multipart/form-data for file uploads)
 * @param {FormData} formData - full_name, id_number, email, otp, id_front, id_back, selfie
 */
export const register = (formData) =>
  API.post('/api/auth/register/', formData);

/**
 * Logout — clears local tokens
 */
export const logout = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

export default API;