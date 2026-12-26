import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BadgeCheck, Search, ShieldAlert, XCircle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api } from '../api/client';
import { CertificateRecord } from '../types';
import { StatusBadge } from '../components/UI';

export const VerifyCertificatePage: React.FC = () => {
  const { certificateId: paramId } = useParams();
  const navigate = useNavigate();
  const [inputId, setInputId] = useState(paramId || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    searched: boolean;
    valid: boolean;
    message: string;
    certificate?: CertificateRecord;
  }>({ searched: false, valid: false, message: '' });

  const performVerify = async (id: string) => {
    const trimmed = id.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await api.get<{ valid: boolean; message: string; certificate: CertificateRecord }>(
        `/certificates/verify/${encodeURIComponent(trimmed)}`
      );
      setResult({ searched: true, valid: res.data.valid, message: res.data.message, certificate: res.data.certificate });
    } catch {
      setResult({
        searched: true,
        valid: false,
        message: 'No certificate record was found matching this ID. Please double-check the ID printed on the certificate.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      setInputId(paramId);
      performVerify(paramId);
    }
  }, [paramId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputId.trim()) return;
    navigate(`/verify/${encodeURIComponent(inputId.trim())}`);
    performVerify(inputId);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-14 sm:px-6">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
            <BadgeCheck className="h-3.5 w-3.5" /> Public Verification Portal
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-[#102A43]">Verify Internship Certificate</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter the unique Certificate ID printed on the PDF certificate (for example, sample ID:{' '}
            <button
              type="button"
              onClick={() => {
                setInputId('EDU-2026-DEMO0001');
                navigate('/verify/EDU-2026-DEMO0001');
              }}
              className="font-semibold text-[#2563EB] underline"
            >
              EDU-2026-DEMO0001
            </button>
            ).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-4 sm:p-5 flex flex-col sm:flex-row gap-3">
          <input
            value={inputId}
            onChange={(e) => setInputId(e.target.value)}
            className="input-field flex-1 font-mono"
            placeholder="EDU-2026-XXXXXXXX"
            required
          />
          <button type="submit" disabled={loading} className="btn-primary px-6">
            <Search className="h-4 w-4" />
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>

        {result.searched && (
          <div className={`mt-8 card overflow-hidden border-2 ${result.valid ? 'border-[#10B981]/50' : 'border-red-300'}`}>
            <div className={`px-6 py-4 flex items-center gap-3 ${result.valid ? 'bg-emerald-50' : 'bg-red-50'}`}>
              {result.valid ? (
                <BadgeCheck className="h-6 w-6 text-[#10B981] shrink-0" />
              ) : (
                <XCircle className="h-6 w-6 text-red-600 shrink-0" />
              )}
              <div>
                <h2 className={`text-base font-bold ${result.valid ? 'text-emerald-900' : 'text-red-900'}`}>
                  {result.valid ? 'Authentic Certificate Record Found' : 'Verification Failed'}
                </h2>
                <p className={`text-xs ${result.valid ? 'text-emerald-700' : 'text-red-700'}`}>{result.message}</p>
              </div>
            </div>

            {result.certificate && (
              <div className="p-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div><span className="text-xs text-slate-500 block">Certificate ID</span><strong className="font-mono text-[#102A43]">{result.certificate.certificateId}</strong></div>
                  <div><span className="text-xs text-slate-500 block">Status</span><StatusBadge status={result.certificate.status} /></div>
                  <div><span className="text-xs text-slate-500 block">Student Name</span><strong className="text-[#102A43]">{result.certificate.studentName}</strong></div>
                  <div><span className="text-xs text-slate-500 block">Roll Number</span><strong className="text-[#102A43]">{result.certificate.universityRollNumber || '-'}</strong></div>
                  <div><span className="text-xs text-slate-500 block">College</span><span className="text-slate-700">{result.certificate.collegeName || '-'}</span></div>
                  <div><span className="text-xs text-slate-500 block">University</span><span className="text-slate-700">{result.certificate.universityName || '-'}</span></div>
                  <div className="sm:col-span-2"><span className="text-xs text-slate-500 block">Program Completed</span><strong className="text-[#2563EB]">{result.certificate.courseTitle}</strong></div>
                  <div><span className="text-xs text-slate-500 block">Duration</span><span>{result.certificate.durationDays} Days ({result.certificate.durationHours} Hours)</span></div>
                  <div><span className="text-xs text-slate-500 block">Completion Date</span><span>{result.certificate.completionDate}</span></div>
                  <div><span className="text-xs text-slate-500 block">Assessment Score</span><strong>{result.certificate.scorePercent}%</strong></div>
                  <div><span className="text-xs text-slate-500 block">Attendance</span><strong>{result.certificate.attendancePercent}%</strong></div>
                </div>

                {result.certificate.approvalDisclaimer && (
                  <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3 flex gap-2 text-xs text-slate-600">
                    <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{result.certificate.approvalDisclaimer}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};
