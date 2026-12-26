import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lock,
  PlayCircle,
  ShieldCheck,
  Upload,
  Video,
  Clock,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { api, downloadBlob, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../i18n/LanguageContext';
import {
  AssessmentData,
  AssignmentItem,
  Course,
  Eligibility,
  LearningMaterial,
  Payment,
} from '../types';
import { EmptyState, LoadingSkeleton, StatCard, StatusBadge } from '../components/UI';

type TabId = 'overview' | 'materials' | 'attendance' | 'assignments' | 'assessment' | 'documents' | 'payments';

interface AttendanceResp {
  attendancePercent: number;
  totalRecords: number;
  records: {
    id: number;
    classId: string;
    sessionTitle: string;
    sessionDate: string;
    attendanceStatus: string;
    attendedMinutes: number;
  }[];
}

interface ResultResp {
  submitted: boolean;
  scorePercent?: number;
  obtainedMarks?: number;
  totalMarks?: number;
  passingPercentage?: number;
  passed?: boolean;
  certificateId?: string | null;
  submittedAt?: string;
}

export const StudentDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const { t, pick } = useLang();

  const [tab, setTab] = useState<TabId>('overview');
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [attendance, setAttendance] = useState<AttendanceResp>({ attendancePercent: 0, totalRecords: 0, records: [] });
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [assessment, setAssessment] = useState<AssessmentData | null>(null);
  const [result, setResult] = useState<ResultResp>({ submitted: false });
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Course selection if none
  const [allCourses, setAllCourses] = useState<Course[]>([]);

  // Assignment form state
  const [asgnText, setAsgnText] = useState<Record<number, string>>({});
  const [asgnFile, setAsgnFile] = useState<Record<number, File | null>>({});
  const [uploadingId, setUploadingId] = useState<number | null>(null);

  // MCQ runner state
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Mock payment state
  const [paying, setPaying] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [payRes, courseListRes] = await Promise.all([
        api.get<Payment[]>('/payments/history'),
        api.get<{ items: Course[] }>('/courses?size=50'),
      ]);
      setPayments(payRes.data);
      setAllCourses(courseListRes.data.items);

      if (user.enrolledCourseId) {
        const cid = user.enrolledCourseId;
        const [cRes, mRes, attRes, asgnRes, elRes, resRes] = await Promise.all([
          api.get<Course>(`/courses/${cid}`),
          api.get<LearningMaterial[]>(`/courses/${cid}/materials`),
          api.get<AttendanceResp>(`/attendance/student/${user.id}?courseId=${cid}`),
          api.get<AssignmentItem[]>(`/assignments/${cid}`),
          api.get<Eligibility>(`/certificates/${cid}/eligibility`),
          api.get<ResultResp>(`/assessments/${cid}/results`),
        ]);
        setCourse(cRes.data);
        setMaterials(mRes.data);
        setAttendance(attRes.data);
        setAssignments(asgnRes.data);
        setEligibility(elRes.data);
        setResult(resRes.data);
        try {
          const assRes = await api.get<AssessmentData>(`/assessments/${cid}`);
          setAssessment(assRes.data);
        } catch {
          setAssessment(null);
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Countdown timer for MCQ exam
  useEffect(() => {
    if (!quizStarted || secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [quizStarted, secondsLeft]);

  const handleSelectCourse = async (courseId: number) => {
    try {
      await api.post('/enrollments', { courseId });
      showToast('Course selected! Complete fee payment to unlock all learning materials.', 'success');
      await refreshUser();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handlePayNow = async () => {
    if (!user?.enrolledCourseId) return;
    setPaying(true);
    try {
      const orderRes = await api.post('/payments/create-order', { courseId: user.enrolledCourseId });
      const o = orderRes.data;
      if (o.mockCheckout) {
        await api.post('/payments/verify', {
          orderId: o.orderId,
          paymentId: o.suggestedMockPaymentId,
          signature: o.suggestedMockSignature,
        });
        showToast('Simulated payment verified! Your enrollment is now ACTIVE.', 'success');
        await refreshUser();
      } else {
        showToast('Live Razorpay order created. Complete checkout in Razorpay modal.', 'info');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleMarkAttendance = async (m: LearningMaterial) => {
    if (!course) return;
    try {
      await api.post('/attendance/mark', {
        courseId: course.id,
        classId: `material-${m.id}`,
        sessionTitle: m.title,
        attendanceStatus: 'PRESENT',
        attendedMinutes: m.durationMinutes || 60,
      });
      showToast('Attendance recorded for this session.', 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSubmitAssignment = async (assignmentId: number) => {
    const text = asgnText[assignmentId] || '';
    const file = asgnFile[assignmentId] || null;
    if (!text.trim() && !file) {
      showToast('Enter submission notes or attach a file.', 'error');
      return;
    }
    setUploadingId(assignmentId);
    try {
      const fd = new FormData();
      fd.append('assignmentId', String(assignmentId));
      fd.append('submissionText', text);
      if (file) fd.append('file', file);
      await api.post('/assignments/submit', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Assignment submitted successfully!', 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploadingId(null);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!course || !assessment) return;
    setSubmittingQuiz(true);
    try {
      const res = await api.post('/assessments/' + course.id + '/submit', { answers });
      setQuizStarted(false);
      showToast(
        res.data.passed
          ? `Congratulations! You passed with ${res.data.scorePercent}%.`
          : `Assessment submitted. Score: ${res.data.scorePercent}%.`,
        res.data.passed ? 'success' : 'info'
      );
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const safeDownload = async (url: string, filename: string) => {
    try {
      await downloadBlob(url, filename);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const completionPct = eligibility
    ? [eligibility.paid, eligibility.attendanceMet, eligibility.assignmentMet, eligibility.assessmentMet].filter(Boolean).length * 25
    : 0;

  const isPaid = user?.paymentStatus === 'PAID';

  const navItems: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: t('overview'), icon: LayoutDashboard },
    { id: 'materials', label: t('materials'), icon: BookOpen },
    { id: 'attendance', label: t('attendance'), icon: CalendarCheck },
    { id: 'assignments', label: t('assignments'), icon: ClipboardList },
    { id: 'assessment', label: t('assessment'), icon: GraduationCap },
    { id: 'documents', label: t('documents'), icon: Award },
    { id: 'payments', label: t('payments'), icon: CreditCard },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <div className="mx-auto max-w-7xl w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="lg:w-64 shrink-0">
            <div className="card p-4 sticky top-20">
              <div className="pb-4 mb-3 border-b border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Student Portal</p>
                <p className="text-sm font-bold text-[#102A43] truncate mt-0.5">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.collegeName || user?.universityName}</p>
                <div className="mt-2"><StatusBadge status={user?.paymentStatus || 'PENDING'} /></div>
              </div>
              <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
                      tab === item.id
                        ? 'bg-[#102A43] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#102A43]'
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          {/* Main */}
          <main className="flex-1 min-w-0 space-y-6">
            {loading ? (
              <LoadingSkeleton rows={6} />
            ) : !course ? (
              <div className="card p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#102A43]">Select Your Internship Program</h2>
                <p className="text-sm text-slate-600 mt-1">You have not selected a program yet. Pick one below to get started.</p>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {allCourses.map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-semibold text-[#2563EB]">{pick(c.category, c.categoryHi)}</span>
                        <h3 className="font-bold text-[#102A43] mt-1">{pick(c.title, c.titleHi)}</h3>
                        <p className="text-xs text-slate-500 mt-1">{c.durationDays} days • ₹{Number(c.feeInr).toLocaleString('en-IN')}</p>
                      </div>
                      <button onClick={() => handleSelectCourse(c.id)} className="btn-primary mt-4 text-xs py-2">
                        Select Program
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Welcome Header */}
                <div className="rounded-2xl bg-[#102A43] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                      {t('welcomeBack')}, {user?.name}
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold mt-1">{pick(course.title, course.titleHi)}</h1>
                    <p className="text-xs text-slate-300 mt-1">
                      Roll No: {user?.universityRollNumber || '-'} • {user?.department || '-'} • {user?.semester || '-'} • Session {user?.academicSession || '2026-27'}
                    </p>
                  </div>
                  {!isPaid && (
                    <button onClick={handlePayNow} disabled={paying} className="btn-accent shrink-0">
                      <CreditCard className="h-4 w-4" />
                      {paying ? 'Processing...' : `Complete Fee Payment (₹${Number(course.feeInr).toLocaleString('en-IN')})`}
                    </button>
                  )}
                </div>

                {/* OVERVIEW */}
                {tab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <StatCard label="Completion Progress" value={`${completionPct}%`} sublabel="4 milestones tracked" icon={<ShieldCheck className="h-5 w-5" />} accent="green" />
                      <StatCard label="Attendance" value={`${attendance.attendancePercent}%`} sublabel={`Required: ≥ ${course.minAttendancePercent}%`} icon={<CalendarCheck className="h-5 w-5" />} accent="blue" />
                      <StatCard label="MCQ Assessment" value={result.submitted ? `${result.scorePercent}%` : 'Pending'} sublabel={`Passing: ≥ ${course.passingPercentage}%`} icon={<GraduationCap className="h-5 w-5" />} accent="navy" />
                      <StatCard label="Payment Status" value={isPaid ? 'PAID' : 'PENDING'} sublabel={user?.paymentRef || 'Action required'} icon={<CreditCard className="h-5 w-5" />} accent={isPaid ? 'green' : 'amber'} />
                    </div>

                    {/* Completion Checklist */}
                    <div className="card p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-[#102A43]">Internship Completion Checklist</h2>
                        <span className="text-xs font-semibold text-[#10B981]">{completionPct}% Done</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-5">
                        <div className="h-full bg-[#10B981] transition-all duration-300" style={{ width: `${completionPct}%` }} />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[
                          { label: 'Program Fee Verified', met: Boolean(eligibility?.paid), action: () => setTab('payments') },
                          { label: `Attendance ≥ ${course.minAttendancePercent}% (Current: ${attendance.attendancePercent}%)`, met: Boolean(eligibility?.attendanceMet), action: () => setTab('materials') },
                          { label: 'Assignment / Report Submitted', met: Boolean(eligibility?.assignmentMet), action: () => setTab('assignments') },
                          { label: `Final MCQ Passed (≥ ${course.passingPercentage}%)`, met: Boolean(eligibility?.assessmentMet), action: () => setTab('assessment') },
                        ].map((m, i) => (
                          <button
                            key={i}
                            onClick={m.action}
                            className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-left hover:border-[#2563EB] transition"
                          >
                            <div className="flex items-center gap-2.5 text-sm font-medium text-[#102A43]">
                              <CheckCircle2 className={`h-4 w-4 shrink-0 ${m.met ? 'text-[#10B981]' : 'text-slate-300'}`} />
                              <span>{m.label}</span>
                            </div>
                            <StatusBadge status={m.met ? 'MET' : 'PENDING'} />
                          </button>
                        ))}
                      </div>
                    </div>

                    {eligibility?.certificate && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-emerald-900">Your Completion Certificate is Ready!</h3>
                          <p className="text-xs text-emerald-700 font-mono mt-0.5">ID: {eligibility.certificate.certificateId}</p>
                        </div>
                        <div className="flex gap-2">
                          <Link to={`/verify/${eligibility.certificate.certificateId}`} className="btn-secondary text-xs">
                            Verify Link
                          </Link>
                          <button
                            onClick={() => safeDownload(`/certificates/${course.id}/download`, `certificate-${eligibility.certificate!.certificateId}.pdf`)}
                            className="btn-accent text-xs"
                          >
                            <Download className="h-4 w-4" /> Download PDF
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* MATERIALS & LIVE CLASSES */}
                {tab === 'materials' && (
                  <div className="card p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#102A43]">Study Materials, Live Classes & Recordings</h2>
                    {!isPaid && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 flex items-center gap-2 text-xs text-amber-900">
                        <Lock className="h-4 w-4 shrink-0" />
                        Complete enrollment payment to unlock protected meeting links and file downloads.
                      </div>
                    )}
                    {materials.length === 0 ? (
                      <EmptyState title={t('noRecords')} />
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {materials.map((m) => (
                          <div key={m.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                                {m.type === 'LIVE_CLASS' ? <Video className="h-4 w-4" /> : m.type === 'RECORDING' ? <PlayCircle className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-sm font-bold text-[#102A43]">{pick(m.title, m.titleHi)}</h3>
                                  <StatusBadge status={m.type} />
                                </div>
                                <p className="text-xs text-slate-600 mt-1">{m.description}</p>
                                {m.durationMinutes && <p className="text-[11px] text-slate-400 mt-0.5">{m.durationMinutes} min</p>}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 shrink-0">
                              {isPaid && (m.type === 'LIVE_CLASS' || m.type === 'RECORDING') && (
                                <button onClick={() => handleMarkAttendance(m)} className="btn-accent text-xs py-1.5 px-3">
                                  <CalendarCheck className="h-3.5 w-3.5" /> Mark Attended
                                </button>
                              )}
                              {isPaid && m.hasFile && (
                                <button
                                  onClick={() => safeDownload(`/courses/${course.id}/materials/${m.id}/download`, m.originalFileName || 'material.pdf')}
                                  className="btn-secondary text-xs py-1.5 px-3"
                                >
                                  <Download className="h-3.5 w-3.5" /> Download
                                </button>
                              )}
                              {isPaid && m.resourceUrl && (
                                m.resourceUrl.startsWith('/api/') ? (
                                  <button
                                    onClick={() => safeDownload(m.resourceUrl!.replace('/api', ''), 'study-guide.pdf')}
                                    className="btn-secondary text-xs py-1.5 px-3"
                                  >
                                    <Download className="h-3.5 w-3.5" /> Guide PDF
                                  </button>
                                ) : (
                                  <a href={m.resourceUrl} target="_blank" rel="noreferrer" className="btn-primary text-xs py-1.5 px-3">
                                    Open <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ATTENDANCE */}
                {tab === 'attendance' && (
                  <div className="card p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#102A43]">Attendance History</h2>
                      <span className="text-sm font-bold text-[#10B981]">{attendance.attendancePercent}% (Min {course.minAttendancePercent}%)</span>
                    </div>
                    {attendance.records.length === 0 ? (
                      <EmptyState title="No attendance records yet" description="Attend live or recorded sessions in Learning Materials and mark attendance." />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                              <th className="py-2.5 pr-4">Session</th>
                              <th className="py-2.5 pr-4">Date</th>
                              <th className="py-2.5 pr-4">Duration</th>
                              <th className="py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {attendance.records.map((r) => (
                              <tr key={r.id}>
                                <td className="py-3 pr-4 font-medium text-[#102A43]">{r.sessionTitle}</td>
                                <td className="py-3 pr-4 text-slate-600">{r.sessionDate}</td>
                                <td className="py-3 pr-4 text-slate-600">{r.attendedMinutes} min</td>
                                <td className="py-3"><StatusBadge status={r.attendanceStatus} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* ASSIGNMENTS */}
                {tab === 'assignments' && (
                  <div className="space-y-4">
                    {assignments.length === 0 ? (
                      <div className="card p-6"><EmptyState title="No assignments published yet" /></div>
                    ) : (
                      assignments.map((a) => (
                        <div key={a.id} className="card p-6 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-bold text-[#102A43]">{pick(a.title, a.titleHi)}</h3>
                              <p className="text-xs text-slate-500 mt-0.5">Due: {a.dueDate} • Max Marks: {a.maxMarks}</p>
                            </div>
                            {a.mySubmission && <StatusBadge status={a.mySubmission.status} />}
                          </div>
                          <p className="text-sm text-slate-600 leading-relaxed">{a.description}</p>

                          {a.mySubmission && (
                            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs space-y-1">
                              <div><strong>Submitted:</strong> {a.mySubmission.submissionText}</div>
                              {a.mySubmission.originalFileName && <div><strong>File:</strong> {a.mySubmission.originalFileName}</div>}
                              {a.mySubmission.marks != null && (
                                <div className="text-emerald-700 font-semibold">
                                  Marks: {a.mySubmission.marks} / {a.maxMarks} {a.mySubmission.feedback && `— "${a.mySubmission.feedback}"`}
                                </div>
                              )}
                            </div>
                          )}

                          {isPaid && a.mySubmission?.status !== 'GRADED' && (
                            <div className="space-y-3 pt-2 border-t border-slate-100">
                              <textarea
                                rows={2}
                                className="input-field"
                                placeholder="Write summary notes or report link..."
                                value={asgnText[a.id] ?? ''}
                                onChange={(e) => setAsgnText({ ...asgnText, [a.id]: e.target.value })}
                              />
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <input
                                  type="file"
                                  accept=".pdf,.doc,.docx,.zip,.png,.jpg,.xlsx"
                                  onChange={(e) => setAsgnFile({ ...asgnFile, [a.id]: e.target.files?.[0] || null })}
                                  className="text-xs text-slate-600"
                                />
                                <button
                                  onClick={() => handleSubmitAssignment(a.id)}
                                  disabled={uploadingId === a.id}
                                  className="btn-primary text-xs py-2"
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                  {uploadingId === a.id ? 'Uploading...' : a.mySubmission ? 'Update Submission' : 'Submit Assignment'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* ASSESSMENT */}
                {tab === 'assessment' && (
                  <div className="card p-6 space-y-5">
                    {result.submitted ? (
                      <div className="text-center py-6 space-y-3">
                        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${result.passed ? 'bg-emerald-100 text-[#10B981]' : 'bg-red-100 text-red-600'}`}>
                          <GraduationCap className="h-7 w-7" />
                        </div>
                        <h2 className="text-xl font-bold text-[#102A43]">
                          Assessment {result.passed ? 'Passed' : 'Completed'}
                        </h2>
                        <p className="text-3xl font-extrabold text-[#102A43]">
                          {result.scorePercent}% <span className="text-sm font-medium text-slate-500">({result.obtainedMarks}/{result.totalMarks})</span>
                        </p>
                        <p className="text-xs text-slate-500">Passing threshold: {result.passingPercentage}% • Evaluated exclusively on server</p>
                        {result.certificateId && (
                          <button
                            onClick={() => safeDownload(`/certificates/${course.id}/download`, `certificate-${result.certificateId}.pdf`)}
                            className="btn-accent mt-2"
                          >
                            <Download className="h-4 w-4" /> Download Certificate ({result.certificateId})
                          </button>
                        )}
                      </div>
                    ) : !assessment ? (
                      <EmptyState title="No active assessment configured yet" />
                    ) : !quizStarted ? (
                      <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#102A43]">{pick(assessment.title, assessment.titleHi)}</h2>
                        <p className="text-sm text-slate-600">{assessment.description}</p>
                        <div className="grid sm:grid-cols-3 gap-3 text-xs">
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3"><strong>{assessment.questions.length}</strong> Questions</div>
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3"><strong>{assessment.durationMinutes} min</strong> Duration</div>
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3"><strong>≥ {assessment.passingPercentage}%</strong> To Pass</div>
                        </div>
                        <button
                          disabled={!isPaid}
                          onClick={() => { setQuizStarted(true); setSecondsLeft(assessment.durationMinutes * 60); }}
                          className="btn-primary"
                        >
                          {isPaid ? 'Start Timed MCQ Assessment' : 'Complete Payment to Unlock'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3 sticky top-16 bg-white z-10">
                          <h2 className="font-bold text-[#102A43]">{pick(assessment.title, assessment.titleHi)}</h2>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 text-[#2563EB] px-3 py-1 text-xs font-mono font-bold">
                            <Clock className="h-3.5 w-3.5" />
                            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                          </span>
                        </div>
                        {assessment.questions.map((q, idx) => (
                          <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                            <p className="text-sm font-semibold text-[#102A43]">
                              {idx + 1}. {pick(q.questionText, q.questionTextHi)}
                            </p>
                            <div className="space-y-2">
                              {q.options.map((opt, oi) => (
                                <label
                                  key={oi}
                                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition ${
                                    answers[q.id] === oi
                                      ? 'border-[#2563EB] bg-blue-50 text-[#102A43] font-medium'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`q-${q.id}`}
                                    checked={answers[q.id] === oi}
                                    onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                        <div className="flex justify-end gap-3">
                          <button onClick={() => setQuizStarted(false)} className="btn-secondary">Cancel</button>
                          <button onClick={handleSubmitQuiz} disabled={submittingQuiz} className="btn-accent">
                            {submittingQuiz ? 'Grading on Server...' : 'Submit Assessment'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* DOCUMENTS & CERTIFICATE */}
                {tab === 'documents' && (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[
                      {
                        title: 'Consent Letter Template',
                        desc: 'Downloadable PDF template for submission to your college coordinator.',
                        enabled: true,
                        onClick: () => safeDownload(`/documents/${course.id}/consent-letter`, 'consent-letter.pdf'),
                      },
                      {
                        title: 'Internship Acceptance Letter',
                        desc: 'Official confirmation of your structured internship enrollment.',
                        enabled: isPaid,
                        onClick: () => safeDownload(`/documents/${course.id}/acceptance-letter`, 'acceptance-letter.pdf'),
                      },
                      {
                        title: 'Internship Report Preparation Guide',
                        desc: 'Recommended structure, chapters, and PDF formatting guidelines.',
                        enabled: true,
                        onClick: () => safeDownload(`/documents/${course.id}/report-guide`, 'report-guide.pdf'),
                      },
                      {
                        title: 'Performance Marksheet',
                        desc: 'Summary of attendance, assignment status, and MCQ evaluation.',
                        enabled: true,
                        onClick: () => safeDownload(`/documents/${course.id}/marksheet`, 'marksheet.pdf'),
                      },
                      {
                        title: 'Completion Certificate (QR Verified)',
                        desc: eligibility?.eligible
                          ? `Ready for download! ID: ${eligibility.certificate?.certificateId || 'Will be generated on download'}`
                          : `Remaining: ${(eligibility?.missingRequirements || []).join(' • ')}`,
                        enabled: Boolean(eligibility?.eligible),
                        onClick: () => safeDownload(`/certificates/${course.id}/download`, 'certificate.pdf'),
                        accent: true,
                      },
                    ].map((doc, i) => (
                      <div key={i} className={`card p-5 flex flex-col justify-between ${doc.accent ? 'border-[#10B981]/40 bg-emerald-50/30' : ''}`}>
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-[#102A43]">{doc.title}</h3>
                            {doc.enabled ? <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" /> : <Lock className="h-4 w-4 text-slate-400 shrink-0" />}
                          </div>
                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{doc.desc}</p>
                        </div>
                        <button
                          disabled={!doc.enabled}
                          onClick={doc.onClick}
                          className={`mt-4 text-xs py-2 ${doc.accent ? 'btn-accent' : 'btn-secondary'}`}
                        >
                          <Download className="h-3.5 w-3.5" /> Download PDF
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* PAYMENTS */}
                {tab === 'payments' && (
                  <div className="card p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#102A43]">Payment History & Receipts</h2>
                      {!isPaid && (
                        <button onClick={handlePayNow} disabled={paying} className="btn-accent text-xs py-2">
                          Pay ₹{Number(course.feeInr).toLocaleString('en-IN')}
                        </button>
                      )}
                    </div>
                    {payments.length === 0 ? (
                      <EmptyState title="No payments yet" description="Complete enrollment payment to receive a downloadable PDF receipt." />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                              <th className="py-2.5 pr-4">Receipt</th>
                              <th className="py-2.5 pr-4">Program</th>
                              <th className="py-2.5 pr-4">Amount</th>
                              <th className="py-2.5 pr-4">Provider</th>
                              <th className="py-2.5 pr-4">Status</th>
                              <th className="py-2.5">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {payments.map((p) => (
                              <tr key={p.id}>
                                <td className="py-3 pr-4 font-mono text-xs">{p.receiptNumber}</td>
                                <td className="py-3 pr-4 font-medium text-[#102A43]">{p.courseTitle}</td>
                                <td className="py-3 pr-4">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                                <td className="py-3 pr-4 text-xs text-slate-600">{p.provider}</td>
                                <td className="py-3 pr-4"><StatusBadge status={p.status} /></td>
                                <td className="py-3">
                                  <button
                                    onClick={() => safeDownload(`/payments/${p.id}/receipt`, `receipt-${p.receiptNumber}.pdf`)}
                                    className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                                  >
                                    <Download className="h-3.5 w-3.5" /> PDF
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
