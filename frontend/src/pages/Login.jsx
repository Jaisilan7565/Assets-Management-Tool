import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Navigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import { setCredentials } from '../store/authSlice';
import { Shield, Eye, EyeOff, Lock, Mail, Loader2 } from 'lucide-react';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Form validation schema
  const validationSchema = Yup.object({
    email: Yup.string()
      .email('Invalid email address')
      .required('Email is required'),
    password: Yup.string()
      .min(6, 'Password must be at least 6 characters')
      .required('Password is required'),
  });

  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const response = await axios.post('/api/auth/login', values);
        dispatch(setCredentials(response.data));
        navigate('/');
      } catch (err) {
        console.error('Login error:', err);
        setErrorMsg(
          err.response?.data?.message || 'Login failed. Please check your credentials.'
        );
      } finally {
        setIsLoading(false);
      }
    },
  });

  // If already authenticated, redirect to home
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-neutral-bg flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      
      {/* Background aesthetic blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary opacity-5 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-primary opacity-5 rounded-full blur-3xl" />

      {/* Brand Header */}
      <div className="flex items-center gap-3 mb-8 select-none z-10">
        <div className="bg-primary p-2.5 rounded-xl text-white shadow-md">
          <Shield size={24} />
        </div>
        <span className="font-sans font-bold text-2xl tracking-tight text-text-main">
          AssetFlow
        </span>
      </div>

      {/* Login Card */}
      <div className="bg-white border border-border-main w-full max-w-md rounded-2xl shadow-xl p-8 z-10 transition-all duration-300">
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-text-main">Sign In</h2>
          <p className="text-xs text-text-muted mt-1">
            Enter your credentials to manage logistical assets
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-3 rounded-lg bg-danger-light border border-danger border-opacity-20 text-xs text-danger font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={formik.handleSubmit} className="space-y-4">
          {/* Email field */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5" htmlFor="email">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
                <Mail size={16} />
              </span>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="admin@gmail.com"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.email}
                className={`w-full pl-10 pr-4 py-2 bg-neutral-bg text-sm text-text-main border rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-200 ${
                  formik.touched.email && formik.errors.email
                    ? 'border-danger focus:border-danger focus:ring-danger'
                    : 'border-border-main'
                }`}
              />
            </div>
            {formik.touched.email && formik.errors.email ? (
              <p className="text-[10px] text-danger mt-1 font-medium">{formik.errors.email}</p>
            ) : null}
          </div>

          {/* Password field */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
                <Lock size={16} />
              </span>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.password}
                className={`w-full pl-10 pr-10 py-2 bg-neutral-bg text-sm text-text-main border rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-200 ${
                  formik.touched.password && formik.errors.password
                    ? 'border-danger focus:border-danger focus:ring-danger'
                    : 'border-border-main'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-text-muted hover:text-text-main transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {formik.touched.password && formik.errors.password ? (
              <p className="text-[10px] text-danger mt-1 font-medium">{formik.errors.password}</p>
            ) : null}
          </div>

          {/* Remember me & forgot link */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center">
              <input
                id="remember"
                type="checkbox"
                className="h-4 w-4 rounded border-border-main text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="remember" className="ml-2 block text-xs text-text-muted select-none cursor-pointer">
                Remember me
              </label>
            </div>
            <a href="#" className="text-xs text-primary font-medium hover:underline">
              Forgot password?
            </a>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-primary hover:bg-primary-hover text-white py-2 rounded-xl text-sm font-semibold shadow-md focus:outline-none transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>
      </div>

      {/* Security notice footer */}
      <p className="text-[10px] text-text-muted mt-8 select-none text-center">
        Authorized Personnel Only. Secured by Enterprise SSL.<br />
        Use admin account: <strong className="text-text-main font-semibold">admin@gmail.com</strong> / <strong className="text-text-main font-semibold">12345678</strong>
      </p>
    </div>
  );
};

export default Login;
