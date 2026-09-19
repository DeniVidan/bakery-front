import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import AdminDashboard from './components/AdminDashboard';
import CustomerDashboard from './components/CustomerDashboard';
import { 
  Lock, 
  Mail, 
  User, 
  Sparkles, 
  CheckCircle, 
  Eye, 
  EyeOff, 
  Clock, 
  AlertCircle
} from 'lucide-react';

function ApplicationRouter() {
  const { user, loading, login, register, loginWithGoogleMock } = useAuth();
  const { t, LanguageSwitcher } = useLanguage();
  
  // Login / signup local state
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Feedback states
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Handle local Auth Submission
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (isRegister && !name) {
      setErrorMsg(t('fullNameRequired', { defaultValue: 'Please specify your full name.' }) === 'fullNameRequired' ? 'Please specify your full name.' : t('fullNameRequired'));
      return;
    }
    if (!email || !password) {
      setErrorMsg(t('fieldsRequired', { defaultValue: 'Email and password fields are required.' }) === 'fieldsRequired' ? 'Email and password fields are required.' : t('fieldsRequired'));
      return;
    }

    try {
      setSubmitting(true);
      if (isRegister) {
        await register(name, email, password);
        setStatusMsg(t('registerSuccess', { defaultValue: 'Your account was successfully registered and is now in PENDING status.' }) === 'registerSuccess' ? 'Your account was successfully registered and is now in PENDING status.' : t('registerSuccess'));
      } else {
        await login(email, password);
      }
    } catch (err) {
      setErrorMsg(t('authFailed', { defaultValue: 'Authentication failed. Please verify credentials.' }) === 'authFailed' ? 'Authentication failed. Please verify credentials.' : t('authFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  // Google Sign-In Simulation
  const triggerGoogleOAuth = async () => {
    setErrorMsg('');
    try {
      setSubmitting(true);
      const mockProfile = {
        name: isRegister ? 'Gourmet Sourdough Fan' : 'Gourmet Sourdough Fan',
        email: email || 'sourdoughfan@google.com',
        id: 'google-oauth-' + Math.floor(Math.random() * 100000),
        picture: ''
      };
      await loginWithGoogleMock(mockProfile);
      if (isRegister) {
        setStatusMsg(t('googleRegisterSuccess', { defaultValue: 'Google registration complete! Status is PENDING.' }) === 'googleRegisterSuccess' ? 'Google registration complete! Status is PENDING.' : t('googleRegisterSuccess'));
      }
    } catch (err) {
      setErrorMsg(t('googleFailed', { defaultValue: 'Google Sign-In failed to verify.' }) === 'googleFailed' ? 'Google Sign-In failed to verify.' : t('googleFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Loading Splash Screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-center p-6 select-none">
        <span className="text-5xl animate-bounce">🍞</span>
        <h2 className="text-xl font-extrabold text-bakery-400 mt-4 uppercase tracking-widest animate-pulse">
          {t('laminatingDough')}
        </h2>
        <p className="text-xs text-slate-500 mt-1">{t('connectingOven')}</p>
      </div>
    );
  }

  // 2. Unauthenticated Login / Register card
  if (!user) {
    return (
      <div className="min-h-screen bg-[#f5f2eb] text-slate-900 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden select-none dark:bg-slate-950 dark:text-slate-100">
        <div className="absolute inset-x-0 top-0 h-2 bg-amber-500" />

        {/* Floating Language Switcher top right */}
        <div className="absolute top-6 right-6 z-50">
          <LanguageSwitcher />
        </div>

        <div className="w-full max-w-md p-7 sm:p-9 rounded-[2rem] bg-white border border-slate-200 shadow-[0_24px_70px_rgba(71,55,33,0.14)] relative z-10 animate-rise dark:bg-slate-900 dark:border-slate-800 dark:shadow-2xl">
          
          {/* Brand Logo & Title */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-2xl mb-3">
              🍞
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
              {t('laPetiteFarine')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">{t('microbakeryMgmt')}</p>
          </div>

          {/* Messages */}
          {errorMsg && (
            <div className="mb-4 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-2xl text-xs flex items-center gap-2.5 animate-fade-in">
              <AlertCircle size={15} className="shrink-0 text-rose-400" />
              <span className="font-medium leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div className="mb-4 p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-2xl text-xs flex items-center gap-2.5 animate-fade-in">
              <CheckCircle size={15} className="shrink-0 text-emerald-400" />
              <span className="font-medium leading-relaxed">{statusMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1.5">{t('fullName')}</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs p-3.5 pl-10 border rounded-2xl bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 focus:outline-none transition dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1.5">{t('emailAddr')}</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="e.g. customer@bakery.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs p-3.5 pl-10 border rounded-2xl bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 focus:outline-none transition dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1.5">{t('password')}</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs p-3.5 pl-10 pr-10 border rounded-2xl bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 focus:outline-none transition dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-3 bg-amber-500 hover:bg-amber-600 text-white font-extrabold py-3.5 rounded-2xl shadow-sm transition active:scale-[0.99] disabled:opacity-50 text-xs uppercase tracking-wider"
            >
              {submitting ? t('laminatingDough') : isRegister ? t('registerAccount') : t('authenticateSession')}
            </button>
          </form>

          {/* Google Sign-In Option */}
          <div className="mt-4">
            <button
              onClick={triggerGoogleOAuth}
              type="button"
              className="w-full border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold py-3 rounded-2xl transition flex items-center justify-center gap-2.5 text-xs text-slate-600 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 15.01 1 12 1 7.24 1 3.23 3.76 1.34 7.78l3.85 2.99C6.1 7.77 8.82 5.04 12 5.04z"/>
                <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.43c-.28 1.44-1.07 2.66-2.3 3.49l3.58 2.78c2.1-1.94 3.78-4.79 3.78-8.42z"/>
                <path fill="#FBBC05" d="M5.19 10.77a7.18 7.18 0 010-4.54L1.34 3.24a11.95 7.15 0 000 10.53l3.85-3z"/>
                <path fill="#34A853" d="M12 23c3.24 0 5.97-1.08 7.96-2.91l-3.58-2.78c-.99.66-2.26 1.05-4.38 1.05-3.18 0-5.9-2.73-6.86-5.73L1.29 16.63C3.18 20.24 7.19 23 12 23z"/>
              </svg>
              <span>{isRegister ? t('registerWithGoogle') : t('signInWithGoogle')}</span>
            </button>
          </div>

          <div className="mt-6 text-center text-xs">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setErrorMsg('');
                setStatusMsg('');
              }}
              className="text-bakery-400 font-bold hover:text-bakery-300 transition"
            >
              {isRegister ? t('alreadyRegistered') : t('newBakeryClient')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. User account is in PENDING state (Invited user verification splash)
  if (user.role !== 'ADMIN' && user.status === 'PENDING') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 select-none relative">
        
        {/* Floating Language Switcher top right */}
        <div className="absolute top-6 right-6 z-50">
          <LanguageSwitcher />
        </div>

        <div className="glass-panel w-full max-w-md p-8 rounded-3xl border border-slate-800 text-center space-y-4 shadow-2xl relative overflow-hidden">
          <Clock size={48} className="mx-auto text-amber-500 animate-pulse" />
          <h2 className="text-xl font-extrabold tracking-tight text-bakery-400 uppercase">
            {t('awaitingApproval')}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {t('awaitingApprovalDesc', { name: user.name })}
          </p>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-[10px] text-slate-500">
            {t('assignedStatus')}: <span className="text-amber-500 font-bold uppercase">{user.status}</span>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-slate-800 hover:bg-slate-700 text-xs font-bold py-2.5 rounded-xl transition"
          >
            {t('checkStatusAgain')}
          </button>
        </div>
      </div>
    );
  }

  // 4. User account is REJECTED
  if (user.role !== 'ADMIN' && user.status === 'REJECTED') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 relative">
        
        {/* Floating Language Switcher top right */}
        <div className="absolute top-6 right-6 z-50">
          <LanguageSwitcher />
        </div>

        <div className="glass-panel w-full max-w-md p-8 rounded-3xl border border-slate-800 text-center space-y-4 shadow-2xl">
          <AlertCircle size={48} className="mx-auto text-red-500" />
          <h2 className="text-xl font-extrabold text-red-500 uppercase">
            {t('accessRestricted')}
          </h2>
          <p className="text-xs text-slate-400">
            {t('accessRestrictedDesc')}
          </p>
        </div>
      </div>
    );
  }

  // 5. Admin Dashboard
  if (user.role === 'ADMIN') {
    return <AdminDashboard />;
  }

  // 6. Approved Customer Dashboard
  return <CustomerDashboard />;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ApplicationRouter />
      </AuthProvider>
    </LanguageProvider>
  );
}
