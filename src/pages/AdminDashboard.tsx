import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CreditCard,
  Download,
  FileSpreadsheet,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  Plus,
  ShieldAlert,
  UserCog,
  Users,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Navbar } from '../components/Navbar';
import { api, downloadBlob, extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { CertificateRecord, College, Course, Payment, University, User } from '../types';
import { ConfirmDialog, LoadingSkeleton, Modal, StatCard, StatusBadge } from '../components/UI';

type AdminTab = 'overview' | 'universities' | 'colleges' | 'coordinators' | 'students' | 'courses' | 'payments' | 'certificates';

export const AdminDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Record<string, any> | null>(null);
  const [universities, setUniversities] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);

  // Modal forms
  const [uniModal, setUniModal] = useState(false);
  const [uniForm, setUniForm] = useState({ name: '', code: '', state: '', address: '' });

  const [colModal, setColModal] = useState(false);
  const [colForm, setColForm] = useState({ name: '', collegeCode: '', universityId: '', city: '', address: '' });

  const [coordModal, setCoordModal] = useState(false);
  const [coordForm, setCoordForm] = useState({ name: '', email: '', mobile: '', collegeId: '', department: '', password: '' });

  const [courseModal, setCourseModal] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '', category: 'Information Technology', durationDays: '30', durationHours: '40',
    feeInr: '1299', description: '', mentorName: '', mentorRole: '', scheduleText: '',
  });

  const [revokeTarget, setRevokeTarget] = useState<CertificateRecord | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, uRes, cRes, coRes, sRes, crRes, pRes, certRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get<University[]>('/universities?includeInactive=true'),
        api.get<College[]>('/colleges?includeInactive=true'),
        api.get<User[]>('/admin/coordinators'),
        api.get<{ items: User[] }>('/admin/students?size=100'),
        api.get<{ items: Course[] }>('/courses?includeInactive=true&size=100'),
        api.get<Payment[]>('/admin/payments'),
        api.get<CertificateRecord[]>('/admin/certificates'),
      ]);
      setStats(dRes.data);
      setUniversities(uRes.data);
      setColleges(cRes.data);
      setCoordinators(coRes.data);
      setStudents(sRes.data.items);
      setCourses(crRes.data.items);
      setPayments(pRes.data);
      setCertificates(certRes.data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateUni = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/universities', uniForm);
      showToast('University added successfully.', 'success');
      setUniModal(false);
      setUniForm({ name: '', code: '', state: '', address: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/colleges', { ...colForm, universityId: Number(colForm.universityId) });
      showToast('College added successfully.', 'success');
      setColModal(false);
      setColForm({ name: '', collegeCode: '', universityId: '', city: '', address: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateCoord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/coordinators', { ...coordForm, collegeId: Number(coordForm.collegeId) });
      showToast('College Coordinator created.', 'success');
      setCoordModal(false);
      setCoordForm({ name: '', email: '', mobile: '', collegeId: '', department: '', password: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/courses', {
        ...courseForm,
        durationDays: Number(courseForm.durationDays),
        durationHours: Number(courseForm.durationHours),
        feeInr: Number(courseForm.feeInr),
      });
      showToast('Course created successfully.', 'success');
      setCourseModal(false);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await api.put(`/admin/certificates/${revokeTarget.id}/revoke`, { reason: 'Revoked by Super Admin' });
      showToast(`Certificate ${revokeTarget.certificateId} revoked.`, 'success');
      setRevokeTarget(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Analytics', icon: LayoutDashboard },
    { id: 'universities', label: 'Universities', icon: Landmark },
    { id: 'colleges', label: 'Colleges', icon: Building2 },
    { id: 'coordinators', label: 'Coordinators', icon: UserCog },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'certificates', label: 'Certificates', icon: Award },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <div className="mx-auto max-w-7xl w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-60 shrink-0">
          <div className="card p-4 sticky top-20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB] mb-3 px-2">Super Admin Console</p>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
                    tab === item.id ? 'bg-[#102A43] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          {loading && !stats ? (
            <LoadingSkeleton rows={6} />
          ) : (
            <>
              {tab === 'overview' && stats && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <h1 className="text-2xl font-extrabold text-[#102A43]">System Analytics & Governance</h1>
                    <button
                      onClick={() => downloadBlob('/admin/students/export', 'eduintern-all-students.xlsx')}
                      className="btn-primary text-xs"
                    >
                      <FileSpreadsheet className="h-4 w-4" /> Export All Students
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Universities" value={stats.totalUniversities} sublabel={`${stats.totalColleges} Colleges`} icon={<Landmark className="h-5 w-5" />} accent="navy" />
                    <StatCard label="Students" value={stats.totalStudents} sublabel={`${stats.paidStudents} Paid • ${stats.totalCoordinators} Coordinators`} icon={<Users className="h-5 w-5" />} accent="blue" />
                    <StatCard label="Total Revenue" value={`₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`} sublabel={`${stats.totalEnrollments} Enrollments`} icon={<IndianRupee className="h-5 w-5" />} accent="green" />
                    <StatCard label="Certificates Issued" value={stats.certificatesIssued} sublabel={`${stats.assessmentsPassed} Assessments Passed`} icon={<Award className="h-5 w-5" />} accent="amber" />
                  </div>

                  <div className="card p-6">
                    <h2 className="text-base font-bold text-[#102A43] mb-4">Revenue by Course (INR)</h2>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.coursePerformance}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="revenue" name="Revenue (INR)" fill="#102A43" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card p-6">
                    <h2 className="text-base font-bold text-[#102A43] flex items-center gap-2 mb-4">
                      <Activity className="h-4 w-4 text-[#2563EB]" /> Recent System Activities
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs">
                      {(stats.recentActivities || []).map((a: any) => (
                        <div key={a.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div>
                            <strong className="text-[#102A43]">{a.action}</strong>
                            <span className="text-slate-500"> • {a.details}</span>
                          </div>
                          <span className="text-slate-400 shrink-0">{a.actorName} ({a.actorRole})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'universities' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#102A43]">Universities ({universities.length})</h2>
                    <button onClick={() => setUniModal(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> Add University</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">State</th><th className="py-2">Status</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {universities.map((u) => (
                          <tr key={u.id}><td className="py-3 pr-4 font-semibold text-[#102A43]">{u.name}</td><td className="py-3 pr-4 font-mono text-xs">{u.code}</td><td className="py-3 pr-4 text-slate-600">{u.state}</td><td className="py-3"><StatusBadge status={u.active ? 'ACTIVE' : 'CANCELLED'} /></td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'colleges' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#102A43]">Colleges ({colleges.length})</h2>
                    <button onClick={() => setColModal(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> Add College</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">College</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">University</th><th className="py-2">City</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {colleges.map((c) => (
                          <tr key={c.id}><td className="py-3 pr-4 font-semibold text-[#102A43]">{c.name}</td><td className="py-3 pr-4 font-mono text-xs">{c.collegeCode}</td><td className="py-3 pr-4 text-xs text-slate-600">{c.universityName}</td><td className="py-3 text-xs text-slate-600">{c.city || '-'}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'coordinators' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#102A43]">College Coordinators ({coordinators.length})</h2>
                    <button onClick={() => setCoordModal(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> Add Coordinator</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Email</th><th className="py-2 pr-4">College</th><th className="py-2">Department</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {coordinators.map((c) => (
                          <tr key={c.id}><td className="py-3 pr-4 font-semibold text-[#102A43]">{c.name}</td><td className="py-3 pr-4 text-xs">{c.email}</td><td className="py-3 pr-4 text-xs text-slate-600">{c.collegeName}</td><td className="py-3 text-xs">{c.department || '-'}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'students' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#102A43]">All Registered Students ({students.length})</h2>
                    <button onClick={() => downloadBlob('/admin/students/export', 'eduintern-students.xlsx')} className="btn-secondary text-xs"><Download className="h-3.5 w-3.5" /> Excel</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">College</th><th className="py-2 pr-4">Program</th><th className="py-2 pr-4">Payment</th><th className="py-2">Cert ID</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {students.map((s) => (
                          <tr key={s.id}>
                            <td className="py-3 pr-4"><div className="font-semibold text-[#102A43]">{s.name}</div><div className="text-xs text-slate-500">{s.email}</div></td>
                            <td className="py-3 pr-4 text-xs text-slate-600">{s.collegeName || '-'}</td>
                            <td className="py-3 pr-4 text-xs">{s.enrolledCourseTitle || '-'}</td>
                            <td className="py-3 pr-4"><StatusBadge status={s.paymentStatus} /></td>
                            <td className="py-3 font-mono text-xs">{s.certificateId || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'courses' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#102A43]">Internship Programs ({courses.length})</h2>
                    <button onClick={() => setCourseModal(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> Add Course</button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {courses.map((c) => (
                      <div key={c.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-[#2563EB]">{c.category}</span><StatusBadge status={c.active ? 'ACTIVE' : 'CANCELLED'} /></div>
                          <h3 className="font-bold text-[#102A43] mt-1">{c.title}</h3>
                          <p className="text-xs text-slate-500 mt-1">{c.durationDays} days • {c.durationHours} hrs • ₹{Number(c.feeInr).toLocaleString('en-IN')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'payments' && (
                <div className="card p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#102A43]">Payment Transactions ({payments.length})</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">Receipt</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Program</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Status</th><th className="py-2">PDF</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 pr-4 font-mono text-xs">{p.receiptNumber}</td>
                            <td className="py-3 pr-4 text-xs font-semibold">{p.studentName}</td>
                            <td className="py-3 pr-4 text-xs text-slate-600">{p.courseTitle}</td>
                            <td className="py-3 pr-4 text-xs font-bold">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                            <td className="py-3 pr-4"><StatusBadge status={p.status} /></td>
                            <td className="py-3"><button onClick={() => downloadBlob(`/payments/${p.id}/receipt`, `receipt-${p.receiptNumber}.pdf`)} className="text-xs font-semibold text-[#2563EB] hover:underline">Receipt</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'certificates' && (
                <div className="card p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#102A43]">Issued Certificates ({certificates.length})</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-4">Cert ID</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Program</th><th className="py-2 pr-4">Score</th><th className="py-2 pr-4">Status</th><th className="py-2">Actions</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {certificates.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 pr-4 font-mono text-xs font-bold">{c.certificateId}</td>
                            <td className="py-3 pr-4 text-xs">{c.studentName}</td>
                            <td className="py-3 pr-4 text-xs text-slate-600">{c.courseTitle}</td>
                            <td className="py-3 pr-4 text-xs">{c.scorePercent}%</td>
                            <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                            <td className="py-3 flex gap-3">
                              <a href={`/verify/${c.certificateId}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#2563EB] hover:underline">Verify</a>
                              {c.status === 'ISSUED' && (
                                <button onClick={() => setRevokeTarget(c)} className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-1">
                                  <ShieldAlert className="h-3.5 w-3.5" /> Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Add University Modal */}
      <Modal open={uniModal} onClose={() => setUniModal(false)} title="Add University" size="md">
        <form onSubmit={handleCreateUni} className="space-y-3">
          <div><label className="label-field">Name *</label><input required className="input-field" value={uniForm.name} onChange={(e) => setUniForm({ ...uniForm, name: e.target.value })} /></div>
          <div><label className="label-field">Code *</label><input required className="input-field" value={uniForm.code} onChange={(e) => setUniForm({ ...uniForm, code: e.target.value })} placeholder="e.g., LU-DEMO" /></div>
          <div><label className="label-field">State *</label><input required className="input-field" value={uniForm.state} onChange={(e) => setUniForm({ ...uniForm, state: e.target.value })} /></div>
          <div><label className="label-field">Address</label><input className="input-field" value={uniForm.address} onChange={(e) => setUniForm({ ...uniForm, address: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setUniModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>

      {/* Add College Modal */}
      <Modal open={colModal} onClose={() => setColModal(false)} title="Add College" size="md">
        <form onSubmit={handleCreateCollege} className="space-y-3">
          <div><label className="label-field">University *</label><select required className="input-field" value={colForm.universityId} onChange={(e) => setColForm({ ...colForm, universityId: e.target.value })}><option value="">Select University</option>{universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
          <div><label className="label-field">College Name *</label><input required className="input-field" value={colForm.name} onChange={(e) => setColForm({ ...colForm, name: e.target.value })} /></div>
          <div><label className="label-field">College Code *</label><input required className="input-field" value={colForm.collegeCode} onChange={(e) => setColForm({ ...colForm, collegeCode: e.target.value })} /></div>
          <div><label className="label-field">City</label><input className="input-field" value={colForm.city} onChange={(e) => setColForm({ ...colForm, city: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setColModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>

      {/* Add Coordinator Modal */}
      <Modal open={coordModal} onClose={() => setCoordModal(false)} title="Add College Coordinator" size="md">
        <form onSubmit={handleCreateCoord} className="space-y-3">
          <div><label className="label-field">College *</label><select required className="input-field" value={coordForm.collegeId} onChange={(e) => setCoordForm({ ...coordForm, collegeId: e.target.value })}><option value="">Select College</option>{colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label-field">Full Name *</label><input required className="input-field" value={coordForm.name} onChange={(e) => setCoordForm({ ...coordForm, name: e.target.value })} /></div>
          <div><label className="label-field">Email *</label><input type="email" required className="input-field" value={coordForm.email} onChange={(e) => setCoordForm({ ...coordForm, email: e.target.value })} /></div>
          <div><label className="label-field">Mobile *</label><input required className="input-field" value={coordForm.mobile} onChange={(e) => setCoordForm({ ...coordForm, mobile: e.target.value })} /></div>
          <div><label className="label-field">Department</label><input className="input-field" value={coordForm.department} onChange={(e) => setCoordForm({ ...coordForm, department: e.target.value })} /></div>
          <div><label className="label-field">Initial Password *</label><input required minLength={8} type="password" className="input-field" value={coordForm.password} onChange={(e) => setCoordForm({ ...coordForm, password: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setCoordModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Create</button></div>
        </form>
      </Modal>

      {/* Add Course Modal */}
      <Modal open={courseModal} onClose={() => setCourseModal(false)} title="Create Internship Course" size="lg">
        <form onSubmit={handleCreateCourse} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label-field">Title *</label><input required className="input-field" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} /></div>
            <div><label className="label-field">Category *</label><input required className="input-field" value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} /></div>
            <div><label className="label-field">Duration (Days)</label><input type="number" required className="input-field" value={courseForm.durationDays} onChange={(e) => setCourseForm({ ...courseForm, durationDays: e.target.value })} /></div>
            <div><label className="label-field">Guided Hours</label><input type="number" required className="input-field" value={courseForm.durationHours} onChange={(e) => setCourseForm({ ...courseForm, durationHours: e.target.value })} /></div>
            <div><label className="label-field">Fee (INR)</label><input type="number" required className="input-field" value={courseForm.feeInr} onChange={(e) => setCourseForm({ ...courseForm, feeInr: e.target.value })} /></div>
            <div><label className="label-field">Lead Mentor</label><input required className="input-field" value={courseForm.mentorName} onChange={(e) => setCourseForm({ ...courseForm, mentorName: e.target.value })} /></div>
          </div>
          <div><label className="label-field">Description *</label><textarea rows={3} required className="input-field" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setCourseModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Create Course</button></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Certificate"
        message={`Are you sure you want to revoke certificate ${revokeTarget?.certificateId}? Public verification will immediately report it as revoked.`}
        confirmLabel="Revoke Certificate"
        danger
        onConfirm={handleRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
};
