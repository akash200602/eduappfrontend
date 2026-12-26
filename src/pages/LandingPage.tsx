import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  GraduationCap,
  Layers,
  ShieldCheck,
  Users,
  Video,
  Award,
  IndianRupee,
  ClipboardCheck,
  FileSpreadsheet,
  Search,
  Send,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api, extractErrorMessage } from '../api/client';
import { Course } from '../types';
import { useLang } from '../i18n/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LoadingSkeleton, EmptyState } from '../components/UI';

const FAQS = [
  {
    qEn: 'Is this internship automatically UGC-approved or credit-bearing?',
    qHi: 'क्या यह इंटर्नशिप स्वतः UGC-अनुमोदित या क्रेडिट-युक्त है?',
    aEn: 'No. EduIntern clearly distinguishes platform-provided structured training from formal university approval or academic credit. Students should confirm credit transfer eligibility with their department and university ordinances before enrolling.',
    aHi: 'नहीं। EduIntern प्लेटफ़ॉर्म-आधारित प्रशिक्षण को औपचारिक विश्वविद्यालय अनुमोदन या क्रेडिट से स्पष्ट रूप से अलग रखता है। नामांकन से पहले अपने विभाग व विश्वविद्यालय नियमों की पुष्टि करें।',
  },
  {
    qEn: 'How are certificates generated and verified?',
    qHi: 'प्रमाणपत्र कैसे जारी और सत्यापित होते हैं?',
    aEn: 'Certificates are generated only after completing payment, minimum attendance, required assignment submission, and passing the server-graded MCQ assessment. Each landscape PDF carries a unique ID and QR code linked to our public verification portal.',
    aHi: 'भुगतान, न्यूनतम उपस्थिति, असाइनमेंट और सर्वर-आधारित MCQ परीक्षा उत्तीर्ण करने के बाद ही प्रमाणपत्र जारी होता है। प्रत्येक PDF में अद्वितीय आईडी और QR कोड होता है।',
  },
  {
    qEn: 'Can colleges onboard an entire batch of students together?',
    qHi: 'क्या महाविद्यालय एक साथ पूरे बैच का पंजीकरण कर सकते हैं?',
    aEn: 'Yes. College Coordinators have a dedicated portal supporting CSV and Excel (.xlsx) bulk uploads with column validation, duplicate detection, and row-level error reporting.',
    aHi: 'हाँ। कॉलेज समन्वयकों के लिए CSV और Excel (.xlsx) बल्क अपलोड, डुप्लिकेट पहचान और पंक्ति-स्तरीय त्रुटि रिपोर्ट की सुविधा उपलब्ध है।',
  },
  {
    qEn: 'How does the online payment work in local development?',
    qHi: 'स्थानीय डेवलपमेंट में ऑनलाइन भुगतान कैसे कार्य करता है?',
    aEn: 'In development mode, a simulated Razorpay-compatible checkout verifies server-generated HMAC-SHA256 signatures before marking any enrollment PAID. Production deployments switch seamlessly to live Razorpay keys via environment variables.',
    aHi: 'डेवलपमेंट मोड में सर्वर-सत्यापित HMAC-SHA256 हस्ताक्षर के साथ मॉक चेकआउट चलता है। प्रोडक्शन में एनवायरनमेंट वेरिएबल से लाइव Razorpay जुड़ता है।',
  },
];

export const LandingPage: React.FC = () => {
  const { t, pick } = useLang();
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [inquiry, setInquiry] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .get<{ items: Course[] }>('/courses?size=20')
      .then((res) => setCourses(res.data.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = Array.from(new Set(courses.map((c) => c.category)));
  const filtered = activeCategory ? courses.filter((c) => c.category === activeCategory) : courses;

  const mentors = courses.slice(0, 4).map((c) => ({
    name: c.mentorName,
    role: c.mentorRole || 'Curriculum Mentor',
    exp: c.mentorExperience || 'Higher Education & Industry Training',
    domain: pick(c.category, c.categoryHi),
  }));

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/support/inquiry', inquiry);
      showToast('Your inquiry has been submitted. Our academic support desk will review it.', 'success');
      setInquiry({ name: '', email: '', message: '' });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* 2. Hero Section */}
      <section className="bg-[#102A43] text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-blue-100 mb-6">
                <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                {t('heroBadge')}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                {t('heroTitle')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                {t('heroSubtitle')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#programs" className="btn-primary px-6 py-3 text-sm">
                  {t('heroPrimaryCta')}
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
                >
                  {t('heroSecondaryCta')}
                </Link>
              </div>
              <p className="mt-6 text-xs text-slate-300/90 leading-relaxed max-w-2xl border-l-2 border-[#10B981] pl-3">
                {t('complianceBanner')}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white text-[#1E293B] p-6 shadow-xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <span className="text-sm font-bold text-[#102A43]">Internship Lifecycle Snapshot</span>
                  <span className="rounded-full bg-emerald-50 text-[#10B981] text-[11px] font-semibold px-2.5 py-0.5">
                    Structured LMS
                  </span>
                </div>
                <ul className="space-y-3.5 text-sm">
                  {[
                    { icon: GraduationCap, text: 'Multi-step student enrollment & university profile' },
                    { icon: IndianRupee, text: 'Transparent fees & signed PDF payment receipts' },
                    { icon: Video, text: 'Live classes, recordings & session attendance tracking' },
                    { icon: ClipboardCheck, text: 'Assignment uploads & server-graded MCQ assessment' },
                    { icon: FileCheck2, text: 'Marksheet, letters & QR-verified completion certificate' },
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <span className="pt-1 text-slate-700 leading-snug">{item.text}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/verify" className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-slate-50 border border-slate-200 py-2.5 text-xs font-semibold text-[#102A43] hover:bg-slate-100 transition">
                  <Search className="h-3.5 w-3.5 text-[#2563EB]" />
                  Public Certificate Verification Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Internship Overview */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">{t('overviewTitle')}</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">{t('overviewSubtitle')}</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Users, title: 'Students', desc: 'Self-registration, learning hub, assignments, exams, and document vault.' },
              { icon: Building2, title: 'College Coordinators', desc: 'Bulk CSV/XLSX onboarding, attendance analytics, grading, and Excel exports.' },
              { icon: Layers, title: 'University Admins', desc: 'Institution setup, course catalog, batch scheduling, revenue & audit logs.' },
              { icon: ShieldCheck, title: 'Public Verifiers', desc: 'Instant authenticity check for any certificate ID or scanned QR code.' },
            ].map((card, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5">
                <card.icon className="h-6 w-6 text-[#2563EB] mb-3" />
                <h3 className="font-bold text-[#102A43] text-sm">{card.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Program Benefits */}
      <section className="py-16 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">{t('benefitsTitle')}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { title: t('b1Title'), desc: t('b1Desc'), icon: ShieldCheck },
              { title: t('b2Title'), desc: t('b2Desc'), icon: ClipboardCheck },
              { title: t('b3Title'), desc: t('b3Desc'), icon: FileCheck2 },
              { title: t('b4Title'), desc: t('b4Desc'), icon: BookOpen },
            ].map((b, i) => (
              <div key={i} className="card p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#10B981] mb-4">
                  <b.icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-[#102A43] text-base">{b.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 & 6. Categories & Course Cards */}
      <section id="programs" className="py-16 bg-white border-y border-slate-200 scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">{t('coursesTitle')}</h2>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">{t('coursesSubtitle')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveCategory('')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                  activeCategory === ''
                    ? 'bg-[#102A43] text-white border-[#102A43]'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t('allCategories')}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                    activeCategory === cat
                      ? 'bg-[#102A43] text-white border-[#102A43]'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : filtered.length === 0 ? (
              <EmptyState title={t('noCourses')} />
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((course) => (
                  <article key={course.id} className="card flex flex-col overflow-hidden hover:shadow-md transition">
                    <div className="h-1.5 bg-[#2563EB]" />
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB]">
                          {pick(course.category, course.categoryHi)}
                        </span>
                        <span className="text-base font-extrabold text-[#102A43]">₹{Number(course.feeInr).toLocaleString('en-IN')}</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#102A43] leading-snug">
                        {pick(course.title, course.titleHi)}
                      </h3>
                      <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {pick(course.description, course.descriptionHi)}
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[#F8FAFC] border border-slate-100 p-3 text-xs text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                          <span>{course.durationDays} {t('days')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-[#10B981]" />
                          <span>{course.durationHours} {t('hours')}</span>
                        </div>
                      </div>

                      <div className="mt-3 text-[11px] text-slate-500 space-y-1">
                        <p><strong className="text-slate-700">{t('eligibilityLabel')}:</strong> {pick(course.eligibility, course.eligibilityHi)}</p>
                        <p><strong className="text-slate-700">{t('completionLabel')}:</strong> Attendance ≥ {course.minAttendancePercent}%, MCQ ≥ {course.passingPercentage}%</p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex gap-2.5 mt-auto">
                        <Link to={`/courses/${course.slug}`} className="btn-secondary flex-1 text-xs py-2">
                          {t('viewDetails')}
                        </Link>
                        <Link to={`/register?courseId=${course.id}`} className="btn-primary flex-1 text-xs py-2">
                          {t('enrollNow')}
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. Five-Step Process */}
      <section id="process" className="py-16 bg-[#F8FAFC] scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">{t('processTitle')}</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-5">
            {[
              { title: t('p1Title'), desc: t('p1Desc') },
              { title: t('p2Title'), desc: t('p2Desc') },
              { title: t('p3Title'), desc: t('p3Desc') },
              { title: t('p4Title'), desc: t('p4Desc') },
              { title: t('p5Title'), desc: t('p5Desc') },
            ].map((step, i) => (
              <div key={i} className="card p-5 relative">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#102A43] text-white text-xs font-bold mb-3">
                  {i + 1}
                </div>
                <h3 className="text-sm font-bold text-[#102A43]">{step.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Faculty & Mentors */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight">{t('mentorsTitle')}</h2>
          <p className="mt-2 text-sm text-slate-600">Sample faculty profiles configured per internship curriculum in the database.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {mentors.map((m, i) => (
              <div key={i} className="card p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#102A43] font-bold text-sm mb-3">
                  {m.name.split(' ').slice(0, 2).map((n) => n[0]).join('')}
                </div>
                <h3 className="font-bold text-[#102A43] text-sm">{m.name}</h3>
                <p className="text-xs font-medium text-[#2563EB] mt-0.5">{m.role}</p>
                <p className="text-xs text-slate-500 mt-2">{m.exp}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10, 11, 12. Learning Experience, College Admin, Outcomes */}
      <section className="py-16 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 lg:grid-cols-3">
          <div className="card p-6">
            <Video className="h-6 w-6 text-[#2563EB] mb-3" />
            <h3 className="text-lg font-bold text-[#102A43]">{t('experienceTitle')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Live schedule & session recordings</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Study guides & report templates</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Timed MCQ exams with instant results</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Consent, acceptance & marksheet PDFs</li>
            </ul>
          </div>
          <div className="card p-6">
            <FileSpreadsheet className="h-6 w-6 text-[#102A43] mb-3" />
            <h3 className="text-lg font-bold text-[#102A43]">{t('collegeFeaturesTitle')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />CSV & Excel (.xlsx) bulk student upload</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Real-time payment & attendance tracking</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />College-scoped student data privacy</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />One-click Excel progress export</li>
            </ul>
          </div>
          <div className="card p-6">
            <Award className="h-6 w-6 text-[#10B981] mb-3" />
            <h3 className="text-lg font-bold text-[#102A43]">{t('outcomesTitle')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Structured project/report deliverable</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Documented guided learning hours</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />Objective performance marksheet</li>
              <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />QR-verifiable completion certificate</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 13. FAQ */}
      <section id="faq" className="py-16 bg-white border-y border-slate-200 scroll-mt-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight text-center">{t('faqTitle')}</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[#102A43]"
                >
                  <span>{pick(faq.qEn, faq.qHi)}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3 bg-white">
                    {pick(faq.aEn, faq.aHi)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14. Contact & Support */}
      <section id="contact" className="py-16 bg-[#F8FAFC] scroll-mt-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#102A43]">{t('contactTitle')}</h2>
            <p className="mt-2 text-sm text-slate-600">{t('contactSubtitle')}</p>
            <form onSubmit={handleInquiry} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Full Name</label>
                  <input
                    required
                    value={inquiry.name}
                    onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                    className="input-field"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="label-field">Email Address</label>
                  <input
                    required
                    type="email"
                    value={inquiry.email}
                    onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                    className="input-field"
                    placeholder="you@university.edu.in"
                  />
                </div>
              </div>
              <div>
                <label className="label-field">Message</label>
                <textarea
                  required
                  rows={3}
                  value={inquiry.message}
                  onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                  className="input-field"
                  placeholder="How can our academic support team help?"
                />
              </div>
              <button type="submit" disabled={sending} className="btn-primary">
                <Send className="h-4 w-4" />
                {sending ? t('loading') : t('sendInquiry')}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
