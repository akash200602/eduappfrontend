import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, CreditCard, Download, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api, downloadBlob, extractErrorMessage } from '../api/client';
import { College, Course, Payment, University, User } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../i18n/LanguageContext';

interface OrderResponse {
  orderId: string;
  paymentDbId: number;
  receiptNumber: string;
  amount: number;
  currency: string;
  provider: string;
  courseTitle: string;
  mockCheckout?: boolean;
  suggestedMockPaymentId?: string;
  suggestedMockSignature?: string;
}

export const RegisterPage: React.FC = () => {
  const [params] = useSearchParams();
  const { t, pick } = useLang();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [universities, setUniversities] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    universityId: '',
    universityName: '',
    collegeId: '',
    collegeName: '',
    universityRollNumber: '',
    universityRegistrationNumber: '',
    department: 'BCA',
    semester: '5th Semester',
    academicSession: '2026-27',
    courseId: params.get('courseId') || '',
    consentAccepted: true,
  });

  const [registeredUser, setRegisteredUser] = useState<User | null>(null);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [completedPayment, setCompletedPayment] = useState<Payment | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<University[]>('/universities'),
      api.get<College[]>('/colleges'),
      api.get<{ items: Course[] }>('/courses?size=50'),
    ]).then(([uRes, cRes, crRes]) => {
      setUniversities(uRes.data);
      setColleges(cRes.data);
      setCourses(crRes.data.items);
      if (!form.courseId && crRes.data.items.length > 0) {
        setForm((prev) => ({ ...prev, courseId: String(crRes.data.items[0].id) }));
      }
    });
  }, []);

  const filteredColleges = form.universityId
    ? colleges.filter((c) => String(c.universityId) === form.universityId)
    : colleges;

  const selectedCourse = courses.find((c) => String(c.id) === form.courseId);

  const steps = [t('step1'), t('step2'), t('step3'), t('step4'), t('step5'), t('step6')];

  const handleNext = () => {
    if (step === 1) {
      if (!form.name.trim() || !form.email.includes('@') || form.mobile.replace(/\D/g, '').length < 10 || form.password.length < 8) {
        showToast('Please enter valid name, email, 10-digit mobile, and password (8+ chars).', 'error');
        return;
      }
    }
    if (step === 2 && !form.universityId && !form.universityName.trim()) {
      showToast('Please select or enter your university.', 'error');
      return;
    }
    if (step === 4 && !form.courseId) {
      showToast('Please select an internship program.', 'error');
      return;
    }
    setStep((s) => Math.min(s + 1, 5));
  };

  const handleCreateAccountAndOrder = async () => {
    setLoading(true);
    try {
      let currentUser = registeredUser;
      if (!currentUser) {
        const regRes = await api.post<{ token: string; user: User }>('/auth/register', {
          name: form.name,
          email: form.email,
          mobile: form.mobile,
          password: form.password,
          universityId: form.universityId ? Number(form.universityId) : null,
          universityName: form.universityName,
          collegeId: form.collegeId ? Number(form.collegeId) : null,
          collegeName: form.collegeName,
          universityRollNumber: form.universityRollNumber,
          universityRegistrationNumber: form.universityRegistrationNumber,
          department: form.department,
          semester: form.semester,
          academicSession: form.academicSession,
          courseId: Number(form.courseId),
        });
        setSession(regRes.data.token, regRes.data.user);
        currentUser = regRes.data.user;
        setRegisteredUser(currentUser);
      }

      const orderRes = await api.post<OrderResponse>('/payments/create-order', { courseId: Number(form.courseId) });
      setOrder(orderRes.data);
      showToast('Order created. Confirm payment below to activate enrollment.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMockPayment = async () => {
    if (!order) return;
    setLoading(true);
    try {
      const verifyRes = await api.post<{ verified: boolean; payment: Payment }>('/payments/verify', {
        orderId: order.orderId,
        paymentId: order.suggestedMockPaymentId,
        signature: order.suggestedMockSignature,
      });
      setCompletedPayment(verifyRes.data.payment);
      setStep(6);
      showToast('Payment verified and internship enrollment activated!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = async () => {
    if (!completedPayment) return;
    try {
      await downloadBlob(`/payments/${completedPayment.id}/receipt`, `receipt-${completedPayment.receiptNumber}.pdf`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-10 sm:px-6">
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">{t('regTitle')}</h1>
          <p className="mt-1 text-sm text-slate-600">Complete the 6-step guided enrollment process.</p>
        </div>

        {/* Stepper */}
        <div className="mb-8 flex items-center justify-between gap-2 overflow-x-auto pb-2">
          {steps.map((label, idx) => {
            const num = idx + 1;
            const done = step > num;
            const active = step === num;
            return (
              <div key={num} className="flex flex-col items-center min-w-[82px]">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold border-2 ${
                    done
                      ? 'bg-[#10B981] border-[#10B981] text-white'
                      : active
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-white border-slate-300 text-slate-500'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : num}
                </div>
                <span className={`mt-1.5 text-[11px] font-medium text-center ${active ? 'text-[#102A43] font-semibold' : 'text-slate-500'}`}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="card p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#102A43]">{t('step1')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Full Name *</label>
                  <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Kavita Mishra" />
                </div>
                <div>
                  <label className="label-field">Mobile Number *</label>
                  <input className="input-field" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="10-digit mobile" />
                </div>
                <div>
                  <label className="label-field">Email Address *</label>
                  <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@college.edu.in" />
                </div>
                <div>
                  <label className="label-field">Create Password *</label>
                  <input type="password" className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 8 characters" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#102A43]">{t('step2')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">University</label>
                  <select
                    className="input-field"
                    value={form.universityId}
                    onChange={(e) => setForm({ ...form, universityId: e.target.value, collegeId: '' })}
                  >
                    <option value="">-- Select University --</option>
                    {universities.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-field">Or Enter University Name</label>
                  <input className="input-field" value={form.universityName} onChange={(e) => setForm({ ...form, universityName: e.target.value })} placeholder="If not listed above" />
                </div>
                <div>
                  <label className="label-field">College</label>
                  <select
                    className="input-field"
                    value={form.collegeId}
                    onChange={(e) => setForm({ ...form, collegeId: e.target.value })}
                  >
                    <option value="">-- Select College --</option>
                    {filteredColleges.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.collegeCode})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-field">Or Enter College Name</label>
                  <input className="input-field" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} placeholder="If not listed above" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#102A43]">{t('step3')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">University Roll Number</label>
                  <input className="input-field" value={form.universityRollNumber} onChange={(e) => setForm({ ...form, universityRollNumber: e.target.value })} placeholder="e.g., 230101125" />
                </div>
                <div>
                  <label className="label-field">Registration Number</label>
                  <input className="input-field" value={form.universityRegistrationNumber} onChange={(e) => setForm({ ...form, universityRegistrationNumber: e.target.value })} placeholder="e.g., REG-2023-125" />
                </div>
                <div>
                  <label className="label-field">Department / Program</label>
                  <input className="input-field" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="BCA / B.Tech / B.Com / BBA" />
                </div>
                <div>
                  <label className="label-field">Semester</label>
                  <select className="input-field" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                    {['1st Semester', '2nd Semester', '3rd Semester', '4th Semester', '5th Semester', '6th Semester', '7th Semester', '8th Semester'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-field">Academic Session</label>
                  <input className="input-field" value={form.academicSession} onChange={(e) => setForm({ ...form, academicSession: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#102A43]">{t('step4')}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {courses.map((c) => {
                  const selected = String(c.id) === form.courseId;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setForm({ ...form, courseId: String(c.id) })}
                      className={`text-left rounded-xl border-2 p-4 transition ${
                        selected ? 'border-[#2563EB] bg-[#EFF6FF]/60' : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#2563EB]">{pick(c.category, c.categoryHi)}</span>
                        <span className="text-sm font-extrabold text-[#102A43]">₹{Number(c.feeInr).toLocaleString('en-IN')}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-[#102A43]">{pick(c.title, c.titleHi)}</h3>
                      <p className="mt-1 text-xs text-slate-500">{c.durationDays} {t('days')} • {c.durationHours} {t('hours')}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && selectedCourse && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#102A43]">{t('step5')}</h2>
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-5 space-y-2.5 text-sm">
                <div className="flex justify-between"><span className="text-slate-600">Student</span><strong className="text-[#102A43]">{form.name}</strong></div>
                <div className="flex justify-between"><span className="text-slate-600">Program</span><strong className="text-[#102A43]">{pick(selectedCourse.title, selectedCourse.titleHi)}</strong></div>
                <div className="flex justify-between"><span className="text-slate-600">Duration</span><span>{selectedCourse.durationDays} {t('days')} / {selectedCourse.durationHours} {t('hours')}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base">
                  <span className="font-semibold text-[#102A43]">Total Payable</span>
                  <strong className="text-[#102A43]">₹{Number(selectedCourse.feeInr).toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                <strong className="block mb-0.5">Compliance Acknowledgement</strong>
                This enrollment is for structured platform-provided training. Academic credit equivalency is subject to your university's ordinances.
              </div>

              {!order ? (
                <button onClick={handleCreateAccountAndOrder} disabled={loading} className="btn-primary w-full py-3">
                  <CreditCard className="h-4 w-4" />
                  {loading ? 'Creating Order...' : 'Register & Create Payment Order'}
                </button>
              ) : (
                <div className="rounded-xl border-2 border-[#2563EB] bg-blue-50/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A43]">
                    <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                    {order.mockCheckout ? 'Simulated Checkout (Development Mode)' : 'Razorpay Payment Checkout'}
                  </div>
                  <div className="text-xs text-slate-600 font-mono space-y-1">
                    <div>Order ID: {order.orderId}</div>
                    <div>Receipt No: {order.receiptNumber}</div>
                    <div>Provider: {order.provider} (Server HMAC-SHA256 Verified)</div>
                  </div>
                  <button onClick={handleVerifyMockPayment} disabled={loading} className="btn-accent w-full py-3">
                    <CheckCircle2 className="h-4 w-4" />
                    {loading ? 'Verifying Signature...' : `Simulate Payment of ₹${order.amount}`}
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 6 && completedPayment && (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#10B981]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#102A43]">Registration & Payment Confirmed</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your internship enrollment is now active. Download your official receipt and enter the student dashboard to access learning materials.
              </p>
              <div className="inline-block rounded-xl bg-[#F8FAFC] border border-slate-200 px-6 py-3 text-xs font-mono text-slate-700 text-left">
                <div>Receipt: <strong>{completedPayment.receiptNumber}</strong></div>
                <div>Payment ID: <strong>{completedPayment.paymentId}</strong></div>
                <div>Amount: <strong>INR {completedPayment.amount}</strong></div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button onClick={handleDownloadReceipt} className="btn-secondary">
                  <Download className="h-4 w-4" /> {t('downloadReceipt')}
                </button>
                <Link to="/student" className="btn-primary">
                  {t('goToDashboard')} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {step < 6 && (
            <div className="mt-8 pt-5 border-t border-slate-100 flex justify-between">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1 || Boolean(order)}
                className="btn-secondary"
              >
                <ArrowLeft className="h-4 w-4" /> {t('back')}
              </button>
              {step < 5 && (
                <button type="button" onClick={handleNext} className="btn-primary">
                  {t('next')} <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};
