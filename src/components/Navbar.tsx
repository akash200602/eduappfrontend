import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Globe, Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === 'SUPER_ADMIN'
      ? '/admin'
      : user?.role === 'COLLEGE_COORDINATOR'
      ? '/coordinator'
      : '/student';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#102A43] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-[#102A43]">EduIntern</span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500">{t('brandTag')}</span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700">
          <a href="/#programs" className="hover:text-[#2563EB] transition">{t('navPrograms')}</a>
          <a href="/#process" className="hover:text-[#2563EB] transition">{t('navProcess')}</a>
          <Link to="/verify" className="hover:text-[#2563EB] transition">{t('navVerify')}</Link>
          <a href="/#faq" className="hover:text-[#2563EB] transition">{t('navFaq')}</a>
          <a href="/#contact" className="hover:text-[#2563EB] transition">{t('navContact')}</a>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#102A43] hover:bg-slate-100 transition"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5 text-[#2563EB]" />
            {lang === 'en' ? 'हिन्दी' : 'English'}
          </button>

          {user ? (
            <>
              <Link to={dashboardPath} className="btn-primary py-2 px-3.5 text-xs">
                <LayoutDashboard className="h-3.5 w-3.5" />
                {t('navDashboard')}
              </Link>
              <button onClick={handleLogout} className="btn-secondary py-2 px-3 text-xs">
                <LogOut className="h-3.5 w-3.5" />
                {t('navLogout')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary py-2 px-3.5 text-xs">
                {t('navLogin')}
              </Link>
              <Link to="/register" className="btn-primary py-2 px-3.5 text-xs">
                {t('navRegister')}
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={toggleLang}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#102A43]"
          >
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>
          <button
            onClick={() => setOpen(!open)}
            className="rounded-lg border border-slate-200 p-2 text-[#102A43]"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            <a href="/#programs" onClick={() => setOpen(false)} className="py-1">{t('navPrograms')}</a>
            <a href="/#process" onClick={() => setOpen(false)} className="py-1">{t('navProcess')}</a>
            <Link to="/verify" onClick={() => setOpen(false)} className="py-1">{t('navVerify')}</Link>
            <a href="/#faq" onClick={() => setOpen(false)} className="py-1">{t('navFaq')}</a>
            <a href="/#contact" onClick={() => setOpen(false)} className="py-1">{t('navContact')}</a>
          </div>
          <div className="pt-2 border-t border-slate-200 flex gap-2">
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setOpen(false)} className="btn-primary flex-1 text-xs">{t('navDashboard')}</Link>
                <button onClick={() => { setOpen(false); handleLogout(); }} className="btn-secondary flex-1 text-xs">{t('navLogout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary flex-1 text-xs">{t('navLogin')}</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn-primary flex-1 text-xs">{t('navRegister')}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
