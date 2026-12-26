import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, CheckCircle2, Clock, IndianRupee, ShieldAlert, User } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api } from '../api/client';
import { Course } from '../types';
import { useLang } from '../i18n/LanguageContext';
import { LoadingSkeleton } from '../components/UI';

export const CourseDetailPage: React.FC = () => {
  const { idOrSlug } = useParams();
  const { t, pick } = useLang();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Course>(`/courses/${idOrSlug}`)
      .then((res) => setCourse(res.data))
      .catch(() => setCourse(null))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/#programs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to Programs
        </Link>

        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : !course ? (
          <div className="card p-10 text-center">
            <h2 className="text-lg font-bold text-[#102A43]">Program Not Found</h2>
            <Link to="/" className="btn-primary mt-4">Return Home</Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-6">
              <div className="card p-6 sm:p-8">
                <span className="inline-block rounded-md bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  {pick(course.category, course.categoryHi)}
                </span>
                <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#102A43]">
                  {pick(course.title, course.titleHi)}
                </h1>
                <p className="mt-3 text-slate-600 leading-relaxed">{pick(course.description, course.descriptionHi)}</p>

                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3">
                    <Clock className="h-4 w-4 text-[#2563EB] mb-1" />
                    <span className="block font-bold text-[#102A43]">{course.durationDays} {t('days')}</span>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3">
                    <BookOpen className="h-4 w-4 text-[#10B981] mb-1" />
                    <span className="block font-bold text-[#102A43]">{course.durationHours} {t('hours')}</span>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3">
                    <IndianRupee className="h-4 w-4 text-[#102A43] mb-1" />
                    <span className="block font-bold text-[#102A43]">₹{Number(course.feeInr).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3">
                    <Calendar className="h-4 w-4 text-amber-600 mb-1" />
                    <span className="block font-bold text-[#102A43]">MCQ ≥ {course.passingPercentage}%</span>
                  </div>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="text-lg font-bold text-[#102A43] mb-4">Learning Outcomes</h2>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {(document.documentElement.lang === 'hi' && course.learningOutcomesHi?.length
                    ? course.learningOutcomesHi
                    : course.learningOutcomes
                  ).map((o, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card p-6">
                <h2 className="text-lg font-bold text-[#102A43] mb-4">Structured Syllabus</h2>
                <div className="divide-y divide-slate-100">
                  {course.syllabus.map((s, i) => (
                    <div key={i} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#2563EB] sm:w-28 shrink-0">{s.week}</span>
                      <span className="text-sm font-medium text-[#102A43]">{s.topic}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-5">
              <div className="card p-6 sticky top-20">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('feeLabel')}</p>
                <p className="text-3xl font-extrabold text-[#102A43] mt-1">₹{Number(course.feeInr).toLocaleString('en-IN')}</p>
                <p className="text-xs text-slate-500 mt-1">Inclusive of LMS access, materials, assessment & PDF certificate upon completion.</p>

                <Link to={`/register?courseId=${course.id}`} className="btn-primary w-full mt-5 py-3">
                  {t('enrollNow')}
                </Link>

                <div className="mt-5 pt-5 border-t border-slate-100 space-y-3 text-xs text-slate-600">
                  <div>
                    <strong className="text-[#102A43] block">{t('eligibilityLabel')}</strong>
                    <span>{pick(course.eligibility, course.eligibilityHi)}</span>
                  </div>
                  <div>
                    <strong className="text-[#102A43] block">Schedule</strong>
                    <span>{course.scheduleText || 'Flexible guided cohort'}</span>
                  </div>
                  <div>
                    <strong className="text-[#102A43] block">{t('completionLabel')}</strong>
                    <span>Attendance ≥ {course.minAttendancePercent}%, Assignment submission, Assessment ≥ {course.passingPercentage}%</span>
                  </div>
                  <div className="flex items-start gap-2 pt-2">
                    <User className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#102A43] block">{course.mentorName}</strong>
                      <span>{course.mentorRole} • {course.mentorExperience}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-lg bg-amber-50 border border-amber-200 p-3 flex gap-2 text-[11px] text-amber-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>Academic credit recognition is governed by your university's rules, not automatically implied by enrollment.</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};
