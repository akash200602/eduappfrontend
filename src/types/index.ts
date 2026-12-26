export type Role = 'SUPER_ADMIN' | 'COLLEGE_COORDINATOR' | 'STUDENT';
export type PaymentStatus = 'PENDING' | 'CREATED' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface User {
  id: number;
  name: string;
  mobile: string;
  email: string;
  role: Role;
  universityId?: number | null;
  universityName?: string | null;
  collegeId?: number | null;
  collegeName?: string | null;
  universityRollNumber?: string | null;
  universityRegistrationNumber?: string | null;
  department?: string | null;
  semester?: string | null;
  academicSession?: string | null;
  enrolledCourseId?: number | null;
  enrolledCourseTitle?: string | null;
  paymentStatus: PaymentStatus;
  paymentRef?: string | null;
  active: boolean;
  attendancePercent?: number;
  assessmentScore?: number | null;
  assessmentPassed?: boolean;
  certificateId?: string | null;
  createdAt?: string;
}

export interface University {
  id: number;
  name: string;
  code: string;
  state: string;
  address?: string;
  approvalDisclaimer?: string;
  academicCreditNote?: string;
  active: boolean;
}

export interface College {
  id: number;
  name: string;
  collegeCode: string;
  universityId: number;
  universityName: string;
  universityCode?: string;
  address?: string;
  city?: string;
  active: boolean;
}

export interface SyllabusItem {
  week: string;
  topic: string;
}

export interface Course {
  id: number;
  title: string;
  titleHi?: string;
  slug: string;
  category: string;
  categoryHi?: string;
  durationDays: number;
  durationHours: number;
  feeInr: number;
  eligibility?: string;
  eligibilityHi?: string;
  description: string;
  descriptionHi?: string;
  learningOutcomes: string[];
  learningOutcomesHi?: string[];
  syllabus: SyllabusItem[];
  mentorName: string;
  mentorRole?: string;
  mentorExperience?: string;
  scheduleText?: string;
  minAttendancePercent: number;
  passingPercentage: number;
  requiresAssignment: boolean;
  requiresAssessment: boolean;
  active: boolean;
  materials?: LearningMaterial[];
  batches?: InternshipBatch[];
  enrollmentCount?: number;
}

export interface LearningMaterial {
  id: number;
  courseId: number;
  title: string;
  titleHi?: string;
  type: 'PDF' | 'VIDEO' | 'LIVE_CLASS' | 'RECORDING' | 'REPORT_TEMPLATE' | 'LINK';
  description?: string;
  resourceUrl?: string | null;
  hasFile: boolean;
  originalFileName?: string;
  scheduledAt?: string;
  durationMinutes?: number;
  moduleOrder: number;
}

export interface InternshipBatch {
  id: number;
  name: string;
  courseId: number;
  courseTitle: string;
  collegeId?: number | null;
  collegeName?: string;
  startDate: string;
  endDate: string;
  capacity: number;
  scheduleText?: string;
  liveMeetingUrl?: string;
  status: string;
}

export interface Payment {
  id: number;
  studentId: number;
  studentName: string;
  studentEmail?: string;
  collegeName?: string;
  courseId: number;
  courseTitle: string;
  orderId: string;
  paymentId?: string;
  receiptNumber: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: string;
  paidAt?: string;
  createdAt: string;
}

export interface AssignmentItem {
  id: number;
  courseId: number;
  title: string;
  titleHi?: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  mySubmission?: AssignmentSubmission;
}

export interface AssignmentSubmission {
  id: number;
  studentId: number;
  studentName: string;
  assignmentId: number;
  assignmentTitle: string;
  maxMarks: number;
  submissionText?: string;
  hasFile: boolean;
  originalFileName?: string;
  status: string;
  marks?: number | null;
  feedback?: string;
  submittedAt: string;
}

export interface AssessmentData {
  id: number;
  courseId: number;
  courseTitle: string;
  title: string;
  titleHi?: string;
  description?: string;
  passingPercentage: number;
  durationMinutes: number;
  alreadySubmitted: boolean;
  questions: {
    id: number;
    questionText: string;
    questionTextHi?: string;
    options: string[];
    marks: number;
  }[];
}

export interface CertificateRecord {
  id: number;
  certificateId: string;
  studentName: string;
  universityName?: string;
  collegeName?: string;
  universityRollNumber?: string;
  courseId: number;
  courseTitle: string;
  durationDays: number;
  durationHours: number;
  issueDate: string;
  completionDate: string;
  scorePercent: number;
  attendancePercent: number;
  verificationUrl: string;
  status: 'ISSUED' | 'REVOKED';
  revocationReason?: string;
  approvalDisclaimer?: string;
}

export interface Eligibility {
  eligible: boolean;
  paid: boolean;
  attendancePercent: number;
  attendanceRequired: number;
  attendanceMet: boolean;
  assignmentSubmittedCount: number;
  assignmentTotalCount: number;
  assignmentMet: boolean;
  assessmentMet: boolean;
  assessmentScore: number | null;
  missingRequirements: string[];
  certificate?: CertificateRecord;
}
