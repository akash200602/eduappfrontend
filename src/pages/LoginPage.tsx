import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, KeyRound, ShieldCheck, UserCheck, Building2, Mail } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../i18n/LanguageContext';
import { User } from '../types';

type PortalTab = 'student' | 'coordinator' | 'admin';
type Mode = 'password' | 'otp' | 'reset';

const IS_DEV = import.meta.env.VITE_APP_ENV !== 'production';

export const LoginPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialRole = (params.get('role') as PortalTab) || 'student';
  const [tab, setTab] = useState<PortalTab>(['student', 'coordinator', 'admin'].includes(initialRole) ? initialRole : 'student');
  const [mode, setMode] = useState<Mode>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { setSession } = useAuth();
  const { showToast } = useToast();
  const { t } = useLang();
  const navigate = useNavigate();

  const navigateForRole = (role: string) => {
    if (role === 'SUPER_ADMIN') navigate('/admin');
    else if (role === 'COLLEGE_COORDINATOR') navigate('/coordinator');
    else navigate('/student');
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint =
        tab === 'admin' ? '/auth/login-admin' : tab === 'coordinator' ? '/auth/login-coordinator' : '/auth/login-student';
      const res = await api.post<{ token: string; user: User }>(endpoint, { identifier, password });
      setSession(res.data.token, res.data.user);
      showToast(`Welcome back, ${res.data.user.name}!`, 'success');
      navigateForRole(res.data.user.role);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!identifier.trim()) {
      showToast('Please enter your registered email or mobile number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const purpose = mode === 'reset' ? 'RESET_PASSWORD' : 'LOGIN';
      const res = await api.post<{ message: string; devOtpHint?: string }>('/auth/request-otp', { identifier, purpose });
      setOtpSent(true);
      setDevOtpHint(res.data.devOtpHint || '');
      showToast(res.data.message, 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'otp') {
        const res = await api.post<{ token: string; user: User }>('/auth/verify-otp-login', { identifier, code: otpCode });
        setSession(res.data.token, res.data.user);
        showToast('Signed in via OTP verification.', 'success');
        navigateForRole(res.data.user.role);
      } else {
        await api.post('/auth/reset-password', { identifier, code: otpCode, newPassword });
        showToast('Password updated! Please sign in with your new password.', 'success');
        setMode('password');
        setOtpSent(false);
        setOtpCode('');
        setNewPassword('');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: PortalTab, id: string, pwd: string) => {
    setTab(role);
    setMode('password');
    setIdentifier(id);
    setPassword(pwd);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:w-7/12 card overflow-hidden">
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50">
            {[
              { id: 'student' as PortalTab, label: t('studentPortal'), icon: GraduationCap },
              { id: 'coordinator' as PortalTab, label: t('coordinatorPortal'), icon: Building2 },
              { id: 'admin' as PortalTab, label: t('adminPortal'), icon: ShieldCheck },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => { setTab(item.id); setMode('password'); setOtpSent(false); setDevOtpHint(''); }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3.5 px-2 text-xs font-semibold border-b-2 transition ${
                  tab === item.id
                    ? 'border-[#2563EB] bg-white text-[#102A43]'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8">
            <h1 className="text-xl font-bold text-[#102A43]">
              {mode === 'reset' ? t('resetPassword') : mode === 'otp' ? t('otpLogin') : tab === 'admin' ? t('adminPortal') : tab === 'coordinator' ? t('coordinatorPortal') : t('studentPortal')}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Secure password or OTP-based authentication with role verification.
            </p>

            {mode === 'password' ? (
              <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
                <div>
                  <label className="label-field">{t('emailOrMobile')}</label>
                  <input
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="input-field"
                    placeholder={tab === 'student' ? 'aarav.student@visc.edu.in' : tab === 'coordinator' ? 'coordinator@visc.edu.in' : 'admin@eduintern.in'}
                  />
                </div>
                <div>
                  <label className="label-field">{t('password')}</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field"
                    placeholder="Enter password"
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                  <KeyRound className="h-4 w-4" />
                  {submitting ? t('loading') : t('signIn')}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                  {tab === 'student' && (
                    <button type="button" onClick={() => { setMode('otp'); setOtpSent(false); }} className="font-semibold text-[#2563EB] hover:underline flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" /> {t('otpLogin')}
                    </button>
                  )}
                  <button type="button" onClick={() => { setMode('reset'); setOtpSent(false); }} className="text-slate-600 hover:underline">
                    {t('forgotPassword')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="label-field">{t('emailOrMobile')}</label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="input-field flex-1"
                      placeholder="Registered email or mobile"
                    />
                    <button type="button" onClick={handleRequestOtp} disabled={submitting} className="btn-secondary shrink-0 text-xs">
                      {t('requestOtp')}
                    </button>
                  </div>
                </div>
                {devOtpHint && IS_DEV && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    Dev Mode OTP Hint: <strong className="font-mono">{devOtpHint}</strong>
                  </div>
                )}
                {otpSent && (
                  <>
                    <div>
                      <label className="label-field">6-Digit OTP</label>
                      <input
                        required
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="input-field font-mono tracking-widest"
                        placeholder="123456"
                      />
                    </div>
                    {mode === 'reset' && (
                      <div>
                        <label className="label-field">{t('newPassword')}</label>
                        <input
                          required
                          minLength={8}
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="input-field"
                          placeholder="Minimum 8 characters"
                        />
                      </div>
                    )}
                    <button type="submit" disabled={submitting} className="btn-primary w-full">
                      {mode === 'otp' ? t('verifyOtp') : t('resetPassword')}
                    </button>
                  </>
                )}
                <button type="button" onClick={() => setMode('password')} className="text-xs font-semibold text-slate-600 hover:underline">
                  ← Back to password login
                </button>
              </form>
            )}

            {tab === 'student' && (
              <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
                New student?{' '}
                <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
                  Start Multi-Step Registration →
                </Link>
              </div>
            )}
          </div>
        </div>

        {IS_DEV && (
          <aside className="w-full lg:w-5/12 card p-6 bg-slate-50/80">
            <div className="flex items-center gap-2 text-[#102A43] font-bold text-sm mb-1">
              <UserCheck className="h-4 w-4 text-[#10B981]" />
              {t('devCredentialsNote')}
            </div>
            <p className="text-xs text-slate-500 mb-4">Click any card to pre-fill credentials for local evaluation.</p>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Super Admin', role: 'admin' as PortalTab, id: 'admin@eduintern.in', pwd: 'Admin@1234', note: 'Full system management & analytics' },
                { label: 'College Coordinator (VISC)', role: 'coordinator' as PortalTab, id: 'coordinator@visc.edu.in', pwd: 'Coord@1234', note: 'Bulk upload, Excel export, college view' },
                { label: 'Student (Completed + Cert)', role: 'student' as PortalTab, id: 'aarav.student@visc.edu.in', pwd: 'Student@1234', note: 'Cert ID: EDU-2026-DEMO0001' },
                { label: 'Student (Ready for Exam)', role: 'student' as PortalTab, id: 'priya.student@visc.edu.in', pwd: 'Student@1234', note: 'Paid & 100% attendance — take MCQ' },
                { label: 'Student (Payment Pending)', role: 'student' as PortalTab, id: 'rohan.student@visc.edu.in', pwd: 'Student@1234', note: 'Test mock payment checkout & receipt' },
              ].map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => fillDemo(d.role, d.id, d.pwd)}
                  className="w-full text-left rounded-lg border border-slate-200 bg-white p-3 hover:border-[#2563EB] transition"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-[#102A43]">{d.label}</strong>
                    <span className="text-[10px] font-semibold uppercase text-[#2563EB]">Fill</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 mt-0.5">{d.id} / {d.pwd}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{d.note}</div>
                </button>
              ))}
            </div>
          </aside>
        )}
      </main>
      <Footer />
    </div>
  );
};
