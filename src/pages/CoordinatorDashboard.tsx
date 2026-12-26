import React, { useEffect, useState, useCallback } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Search,
  Upload,
  Users,
  Eye,
  IndianRupee,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Navbar } from '../components/Navbar';
import { api, downloadBlob, extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AssignmentSubmission, User } from '../types';
import { EmptyState, LoadingSkeleton, Modal, StatCard, StatusBadge } from '../components/UI';

interface BulkSummary {
  totalRows: number;
  created: number;
  updated: number;
  failed: number;
  errors: { row: number; email: string; error: string }[];
}

export const CoordinatorDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState<Record<string, any> | null>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkSummary | null>(null);

  const [selectedStudent, setSelectedStudent] = useState<Record<string, any> | null>(null);
  const [gradeTarget, setGradeTarget] = useState<AssignmentSubmission | null>(null);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, sRes, subRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get<{ items: User[] }>(`/admin/students?size=100&search=${encodeURIComponent(search)}&paymentStatus=${payFilter}`),
        api.get<AssignmentSubmission[]>('/assignments/submissions/manage'),
      ]);
      setStats(dRes.data);
      setStudents(sRes.data.items);
      setSubmissions(subRes.data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, payFilter, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBulkUpload = async () => {
    if (!uploadFile) {
      showToast('Select a CSV or XLSX file first.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      const res = await api.post<BulkSummary>('/admin/bulk-upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBulkResult(res.data);
      showToast(`Processed ${res.data.totalRows} rows (${res.data.created} created, ${res.data.failed} failed).`, 'success');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const openProfile = async (id: number) => {
    try {
      const res = await api.get(`/admin/students/${id}`);
      setSelectedStudent(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const submitGrade = async () => {
    if (!gradeTarget) return;
    try {
      await api.put(`/assignments/submissions/${gradeTarget.id}/grade`, {
        marks: Number(gradeMarks),
        feedback: gradeFeedback,
      });
      showToast('Submission graded successfully.', 'success');
      setGradeTarget(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto max-w-7xl w-full flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">College Coordinator Portal</p>
            <h1 className="text-2xl font-extrabold text-[#102A43]">{stats?.collegeName || 'College Dashboard'}</h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button onClick={() => { setBulkResult(null); setUploadOpen(true); }} className="btn-secondary text-xs">
              <Upload className="h-4 w-4" /> Bulk Upload (CSV/XLSX)
            </button>
            <button
              onClick={() => downloadBlob('/admin/students/export', 'college-students.xlsx').catch((e) => showToast(extractErrorMessage(e), 'error'))}
              className="btn-primary text-xs"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export Excel
            </button>
          </div>
        </div>

        {loading && !stats ? (
          <LoadingSkeleton rows={6} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard label="Total Students" value={stats?.totalStudents ?? 0} icon={<Users className="h-5 w-5" />} accent="navy" />
              <StatCard label="Paid / Active" value={stats?.paidStudents ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
              <StatCard label="Avg Attendance" value={`${stats?.averageAttendancePercent ?? 0}%`} icon={<ClipboardCheck className="h-5 w-5" />} accent="blue" />
              <StatCard label="Assessments Passed" value={stats?.assessmentsPassed ?? 0} icon={<GraduationCap className="h-5 w-5" />} accent="amber" />
              <StatCard label="Certificates" value={stats?.certificatesIssued ?? 0} icon={<Award className="h-5 w-5" />} accent="green" />
            </div>

            {stats && stats.coursePerformance?.length > 0 && (
              <div className="card p-6">
                <h2 className="text-base font-bold text-[#102A43] mb-4">Program Enrollment & Completion Overview</h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.coursePerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="enrollments" name="Enrollments" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="certificates" name="Certificates" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Students Table */}
            <div className="card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#102A43]">College Students ({students.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-field pl-9 py-2 text-xs w-60"
                      placeholder="Search name, email, roll no..."
                    />
                  </div>
                  <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className="input-field py-2 text-xs w-36">
                    <option value="ALL">All Payments</option>
                    <option value="PAID">Paid</option>
                    <option value="PENDING">Pending</option>
                  </select>
                </div>
              </div>

              {students.length === 0 ? (
                <EmptyState title="No students found" description="Upload a CSV/XLSX roster or wait for students to register." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Student</th>
                        <th className="py-2.5 pr-4">Roll No.</th>
                        <th className="py-2.5 pr-4">Program</th>
                        <th className="py-2.5 pr-4">Payment</th>
                        <th className="py-2.5 pr-4">Attendance</th>
                        <th className="py-2.5 pr-4">MCQ</th>
                        <th className="py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#102A43]">{s.name}</div>
                            <div className="text-xs text-slate-500">{s.email}</div>
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs">{s.universityRollNumber || '-'}</td>
                          <td className="py-3 pr-4 text-xs text-slate-700">{s.enrolledCourseTitle || '-'}</td>
                          <td className="py-3 pr-4"><StatusBadge status={s.paymentStatus} /></td>
                          <td className="py-3 pr-4 text-xs font-semibold">{s.attendancePercent ?? 0}%</td>
                          <td className="py-3 pr-4 text-xs">{s.assessmentScore != null ? `${s.assessmentScore}%` : '-'}</td>
                          <td className="py-3 flex items-center gap-2">
                            <button onClick={() => openProfile(s.id)} className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5" /> View
                            </button>
                            {s.certificateId && s.enrolledCourseId && (
                              <button
                                onClick={() => downloadBlob(`/certificates/${s.enrolledCourseId}/download?studentId=${s.id}`, `cert-${s.certificateId}.pdf`)}
                                className="text-xs font-semibold text-[#10B981] hover:underline inline-flex items-center gap-1"
                              >
                                <Download className="h-3.5 w-3.5" /> Cert
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Assignment Review */}
            <div className="card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#102A43]">Recent Assignment Submissions</h2>
              {submissions.length === 0 ? (
                <EmptyState title="No assignment submissions yet" />
              ) : (
                <div className="divide-y divide-slate-100">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#102A43]">{sub.studentName} — {sub.assignmentTitle}</p>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{sub.submissionText || sub.originalFileName}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <StatusBadge status={sub.status} />
                        {sub.marks != null && <span className="text-xs font-bold text-emerald-700">{sub.marks}/{sub.maxMarks}</span>}
                        <button
                          onClick={() => { setGradeTarget(sub); setGradeMarks(String(sub.marks ?? '')); setGradeFeedback(sub.feedback || ''); }}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          Grade
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Bulk Upload Modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Bulk Upload Students (CSV / XLSX)">
        <div className="space-y-4 text-sm">
          <p className="text-xs text-slate-600 leading-relaxed">
            Required columns: <code className="bg-slate-100 px-1 rounded">name, email, mobile</code>. Optional columns:{' '}
            <code className="bg-slate-100 px-1 rounded">universityRollNumber, department, semester, academicSession, courseSlug, password</code>.
          </p>
          <input type="file" accept=".csv,.xlsx" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="input-field text-xs" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setUploadOpen(false)} className="btn-secondary">Close</button>
            <button onClick={handleBulkUpload} disabled={uploading} className="btn-primary">
              {uploading ? 'Processing...' : 'Upload & Process'}
            </button>
          </div>
          {bulkResult && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex gap-4 font-semibold">
                <span>Total: {bulkResult.totalRows}</span>
                <span className="text-emerald-700">Created: {bulkResult.created}</span>
                <span className="text-blue-700">Updated: {bulkResult.updated}</span>
                <span className="text-red-700">Failed: {bulkResult.failed}</span>
              </div>
              {bulkResult.errors.length > 0 && (
                <ul className="max-h-40 overflow-y-auto space-y-1 text-red-700 pt-2 border-t border-slate-200">
                  {bulkResult.errors.map((e, i) => (
                    <li key={i}>Row {e.row} ({e.email || 'no email'}): {e.error}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Student Profile Modal */}
      <Modal open={Boolean(selectedStudent)} onClose={() => setSelectedStudent(null)} title="Student Profile">
        {selectedStudent && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-4">
              <div><span className="text-slate-500 block">Name</span><strong>{selectedStudent.student.name}</strong></div>
              <div><span className="text-slate-500 block">Email</span><span>{selectedStudent.student.email}</span></div>
              <div><span className="text-slate-500 block">Mobile</span><span>{selectedStudent.student.mobile}</span></div>
              <div><span className="text-slate-500 block">Roll Number</span><span>{selectedStudent.student.universityRollNumber || '-'}</span></div>
              <div><span className="text-slate-500 block">Department / Sem</span><span>{selectedStudent.student.department} / {selectedStudent.student.semester}</span></div>
              <div><span className="text-slate-500 block">Payment</span><StatusBadge status={selectedStudent.student.paymentStatus} /></div>
            </div>
            {selectedStudent.eligibility && (
              <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <div className="font-bold text-[#102A43]">Internship Progress</div>
                <div>Attendance: <strong>{selectedStudent.eligibility.attendancePercent}%</strong> (Req: {selectedStudent.eligibility.attendanceRequired}%)</div>
                <div>Assignments Submitted: <strong>{selectedStudent.eligibility.assignmentSubmittedCount} / {selectedStudent.eligibility.assignmentTotalCount}</strong></div>
                <div>MCQ Score: <strong>{selectedStudent.eligibility.assessmentScore ?? 'Pending'}</strong></div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Grade Assignment Modal */}
      <Modal open={Boolean(gradeTarget)} onClose={() => setGradeTarget(null)} title="Grade Assignment Submission" size="md">
        {gradeTarget && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600">
              <strong>{gradeTarget.studentName}</strong> — {gradeTarget.assignmentTitle} (Max {gradeTarget.maxMarks})
            </div>
            <div>
              <label className="label-field">Marks (0–{gradeTarget.maxMarks})</label>
              <input type="number" min={0} max={gradeTarget.maxMarks} value={gradeMarks} onChange={(e) => setGradeMarks(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-field">Feedback</label>
              <textarea rows={3} value={gradeFeedback} onChange={(e) => setGradeFeedback(e.target.value)} className="input-field" placeholder="Constructive review notes..." />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setGradeTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={submitGrade} className="btn-primary">Save Grade</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
