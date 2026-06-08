import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, CircleDollarSign, Building2, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { UserRole } from '../../types';

type LoginStep = 'credentials' | 'otp';

const MOCK_OTP = '123456';
const OTP_RESEND_COOLDOWN_SECONDS = 30;
const OTP_MAX_FAILED_ATTEMPTS = 3;
const OTP_LOCKOUT_SECONDS = 60;

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('entrepreneur');
  const [otp, setOtp] = useState('');
  const [loginStep, setLoginStep] = useState<LoginStep>('credentials');
  const [otpResendSeconds, setOtpResendSeconds] = useState(0);
  const [otpFailedAttempts, setOtpFailedAttempts] = useState(0);
  const [otpLockoutSeconds, setOtpLockoutSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (otpResendSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setOtpResendSeconds(previous => (previous > 0 ? previous - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [otpResendSeconds]);

  useEffect(() => {
    if (otpLockoutSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setOtpLockoutSeconds(previous => (previous > 0 ? previous - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [otpLockoutSeconds]);
  
  const moveToOtpStep = async (): Promise<void> => {
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required');
      return;
    }

    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    setLoginStep('otp');
    setOtp('');
    setOtpResendSeconds(OTP_RESEND_COOLDOWN_SECONDS);
    setOtpFailedAttempts(0);
    setOtpLockoutSeconds(0);
    setError(null);
    setIsLoading(false);
  };

  const verifyOtpAndLogin = async (): Promise<void> => {
    if (otpLockoutSeconds > 0) {
      setError(`Too many failed attempts. Try again in ${otpLockoutSeconds}s.`);
      return;
    }

    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      setError('Enter a valid 6-digit OTP code');
      return;
    }

    if (otp !== MOCK_OTP) {
      const nextAttemptCount = otpFailedAttempts + 1;

      if (nextAttemptCount >= OTP_MAX_FAILED_ATTEMPTS) {
        setOtpFailedAttempts(0);
        setOtpLockoutSeconds(OTP_LOCKOUT_SECONDS);
        setError(`Too many failed attempts. OTP verification locked for ${OTP_LOCKOUT_SECONDS}s.`);
        return;
      }

      setOtpFailedAttempts(nextAttemptCount);
      setError(`Invalid OTP. Use 123456 for this demo. ${OTP_MAX_FAILED_ATTEMPTS - nextAttemptCount} attempt(s) left.`);
      return;
    }

    setOtpFailedAttempts(0);
    setOtpLockoutSeconds(0);
    await login(email, password, role);
    navigate(role === 'entrepreneur' ? '/dashboard/entrepreneur' : '/dashboard/investor');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      if (loginStep === 'credentials') {
        await moveToOtpStep();
      } else {
        await verifyOtpAndLogin();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToCredentials = (): void => {
    setLoginStep('credentials');
    setOtp('');
    setOtpResendSeconds(0);
    setOtpFailedAttempts(0);
    setOtpLockoutSeconds(0);
    setError(null);
  };

  const handleResendOtp = (): void => {
    if (otpResendSeconds > 0 || otpLockoutSeconds > 0) {
      return;
    }

    setOtp('');
    setOtpResendSeconds(OTP_RESEND_COOLDOWN_SECONDS);
    setError(null);
  };
  
  // For demo purposes, pre-filled credentials
  const fillDemoCredentials = (userRole: UserRole) => {
    if (userRole === 'entrepreneur') {
      setEmail('sarah@techwave.io');
      setPassword('password123');
    } else {
      setEmail('michael@vcinnovate.com');
      setPassword('password123');
    }
    setRole(userRole);
    setLoginStep('credentials');
    setOtp('');
    setOtpResendSeconds(0);
    setOtpFailedAttempts(0);
    setOtpLockoutSeconds(0);
    setError(null);
  };
  
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 bg-primary-600 rounded-md flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
              <path d="M20 7H4C2.89543 7 2 7.89543 2 9V19C2 20.1046 2.89543 21 4 21H20C21.1046 21 22 20.1046 22 19V9C22 7.89543 21.1046 7 20 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 21V5C16 3.89543 15.1046 3 14 3H10C8.89543 3 8 3.89543 8 5V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Sign in to Business Nexus
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Connect with investors and entrepreneurs
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && (
            <div className="mb-4 bg-error-50 border border-error-500 text-error-700 px-4 py-3 rounded-md flex items-start">
              <AlertCircle size={18} className="mr-2 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            {loginStep === 'credentials' ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    I am a
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      className={`py-3 px-4 border rounded-md flex items-center justify-center transition-colors ${
                        role === 'entrepreneur'
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                      onClick={() => setRole('entrepreneur')}
                    >
                      <Building2 size={18} className="mr-2" />
                      Entrepreneur
                    </button>
                    
                    <button
                      type="button"
                      className={`py-3 px-4 border rounded-md flex items-center justify-center transition-colors ${
                        role === 'investor'
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                      onClick={() => setRole('investor')}
                    >
                      <CircleDollarSign size={18} className="mr-2" />
                      Investor
                    </button>
                  </div>
                </div>
                
                <Input
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  fullWidth
                  startAdornment={<User size={18} />}
                  className="text-slate-600"
                />
                
                <Input
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  fullWidth
                  className="text-slate-600"
                />
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                      Remember me
                    </label>
                  </div>

                  <div className="text-sm">
                    <a href="#" className="font-medium text-primary-600 hover:text-primary-500">
                      Forgot your password?
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-md border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
                  Two-factor authentication enabled for this account. Enter the 6-digit OTP sent to your email. Demo code: <span className="font-semibold">123456</span>.
                </div>

                <Input
                  label="One-time password"
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  fullWidth
                    placeholder="Enter 6-digit code"
                    className="text-slate-600"
                />

                <div className="space-y-2 text-xs text-gray-600">
                  <p>
                    Failed attempts before lockout: {otpFailedAttempts}/{OTP_MAX_FAILED_ATTEMPTS}
                  </p>
                  {otpLockoutSeconds > 0 ? (
                    <p className="font-medium text-error-700">
                      OTP locked. Retry in {otpLockoutSeconds}s.
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="font-medium text-primary-600 hover:text-primary-500 disabled:text-gray-400"
                      onClick={handleResendOtp}
                      disabled={otpResendSeconds > 0}
                    >
                      {otpResendSeconds > 0
                        ? `Resend OTP in ${otpResendSeconds}s`
                        : 'Resend OTP'}
                    </button>
                  )}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={handleBackToCredentials}
                >
                  Back to credentials
                </Button>
              </>
            )}
            
            <Button
              type="submit"
              fullWidth
              isLoading={isLoading}
              leftIcon={<LogIn size={18} />}
              disabled={loginStep === 'otp' && otpLockoutSeconds > 0}
            >
              {loginStep === 'credentials' ? 'Continue to OTP' : 'Verify and sign in'}
            </Button>
          </form>
          
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Demo Accounts</span>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => fillDemoCredentials('entrepreneur')}
                leftIcon={<Building2 size={16} />}
              >
                Entrepreneur Demo
              </Button>
              
              <Button
                variant="outline"
                onClick={() => fillDemoCredentials('investor')}
                leftIcon={<CircleDollarSign size={16} />}
              >
                Investor Demo
              </Button>
            </div>
          </div>
          
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or</span>
              </div>
            </div>
            
            <div className="mt-2 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};