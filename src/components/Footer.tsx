import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldAlert } from 'lucide-react';
import { useLang } from '../i18n/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLang();
  return (
    <footer className="bg-[#102A43] text-slate-300 mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight">EduIntern</span>
            </div>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {t('overviewSubtitle')}
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-white/5 border border-white/10 p-3 text-xs text-slate-300 max-w-lg">
              <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{t('complianceBanner')}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/#programs" className="hover:text-white transition">{t('navPrograms')}</a></li>
              <li><a href="/#process" className="hover:text-white transition">{t('navProcess')}</a></li>
              <li><Link to="/verify" className="hover:text-white transition">{t('navVerify')}</Link></li>
              <li><a href="/#faq" className="hover:text-white transition">{t('navFaq')}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login?role=student" className="hover:text-white transition">{t('studentPortal')}</Link></li>
              <li><Link to="/login?role=coordinator" className="hover:text-white transition">{t('coordinatorPortal')}</Link></li>
              <li><Link to="/login?role=admin" className="hover:text-white transition">{t('adminPortal')}</Link></li>
              <li><Link to="/register" className="hover:text-white transition">{t('navRegister')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} {t('footerRights')}</span>
          <span>English / हिन्दी • Role-Based Academic LMS</span>
        </div>
      </div>
    </footer>
  );
};
