export type AnimalStatus =
  | 'Healthy'
  | 'Injured'
  | 'Under Observation'
  | 'Under Treatment'
  | 'Quarantine'

export type AnimalGender = 'Male' | 'Female'

export interface WeightHistoryEntry {
  date: string // YYYY-MM-DD
  weightKg: number
  recordedBy?: string
  note?: string
  examinationId?: string
}

export interface AnimalRecord {
  id: string
  name: string
  species: string
  speciesType: string
  gender: AnimalGender
  enclosureId: string | null
  status: AnimalStatus
  image: string
  archived?: boolean
  age?: string
  currentWeightKg?: number
  weightRecordedAt?: string
  weightHistory?: WeightHistoryEntry[]
}

export type AttentionPriority = 'High' | 'Medium' | 'Normal'

export type ObservationStatus = 'Pending Review' | 'Reviewed'

export interface ObservationReport {
  id: string
  animalId: string
  caseId: string | null
  concern: string
  priority: AttentionPriority
  reportedByKeeper: string
  reportedAt: string
  isNew: boolean
  status: ObservationStatus
}

export type MedicalCaseStatus =
  | 'Open'
  | 'Under Treatment'
  | 'Monitoring'
  | 'Cleared'
  | 'Closed'

export interface MedicalCase {
  id: string
  animalId: string
  reportedConcern: string
  priority: AttentionPriority
  status: MedicalCaseStatus
  openedAt: string
  attendingVet: string
  diagnosis?: string
  sourceExaminationId?: string
  clinicalOutcome?: string
  clearedByVet?: string
  clearedAt?: string
  notes?: string
}

export type StandardizedCheckupType =
  | 'Initial Checkup'
  | 'Routine Checkup'
  | 'Follow-up Checkup'

export type ExamType =
  | StandardizedCheckupType
  | 'Regular Checkup'
  | 'Periodic Health Assessment'
  | 'Follow-up Examination'
  | 'Treatment Reassessment'
  | 'Emergency Assessment'

export type ExamStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled'

export type FindingStatus =
  | 'Healthy / Stable'
  | 'Observation Needed'
  | 'Requires Treatment'

export type OverallAssessmentOption =
  | 'Healthy'
  | 'Needs Monitoring'
  | 'Requires Treatment'
  | 'Requires Further Examination'

export interface ExaminationMeasurements {
  weightKg?: number
  temperatureC?: string
  heartRateBpm?: string
  respiratoryRateBpm?: string
}

export interface ExaminationPhysicalFindings {
  generalAppearance: string
  bodyCondition?: string
  skinCoatFeathers?: string
  respiratory?: string
  integumentOthers?: string
}

export interface ExaminationTreatmentPlanData {
  treatmentName: string
  medicationName: string
  dosage: string
  frequency: string
  startDate: string
  endDate: string
  durationDays: number
  instructionsForKeeper: string
}

export interface ExaminationAssessmentData {
  overallAssessment: OverallAssessmentOption
  diagnosis?: string
  findingsSummary: string
  additionalRemarks?: string
  treatmentPlan?: ExaminationTreatmentPlanData
}

export interface ExaminationRecord {
  id: string
  caseId: string | null
  animalId: string
  examType: ExamType
  scheduledDate: string // YYYY-MM-DD (local)
  scheduledTime: string // e.g. '09:00 AM'
  status: ExamStatus
  requestedBy?: string
  reason?: string
  findingStatus?: FindingStatus
  vitals?: string
  clinicalNotes?: string
  performedBy: string
  measurements?: ExaminationMeasurements
  physicalFindings?: ExaminationPhysicalFindings
  assessment?: ExaminationAssessmentData
}

export type DispensingStatus = 'Pending Dispense' | 'Dispensed'

export interface AdministrationLog {
  id: string
  administeredAt: string
  administeredBy: string
  doseGiven: string
  notes?: string
}

export type TreatmentStatus = 'Active' | 'Completed' | 'Discontinued'

export type TreatmentMessageRole = 'Keeper' | 'Veterinarian'

export interface TreatmentUpdateAttachment {
  id: string
  url: string
  caption?: string
}

export interface TreatmentUpdateMessage {
  id: string
  senderRole: TreatmentMessageRole
  senderName: string
  createdAt: string
  priority?: AttentionPriority
  message: string
  attachments?: TreatmentUpdateAttachment[]
}

export interface TreatmentHistoryEvent {
  id: string
  timestamp: string
  actor: string
  action: string
  details?: string
}

export interface TreatmentPlanSnapshot {
  treatmentName?: string
  medicationName: string
  dosage: string
  frequency: string
  startDate?: string
  endDate?: string
  durationDays: number
  instructionsForKeeper?: string
}

export interface TreatmentPlanUpdateRecord {
  id: string
  entryNumber: number
  updatedAt: string
  updatedBy: string
  isInitial?: boolean
  previousPlan?: TreatmentPlanSnapshot | null
  newPlan: TreatmentPlanSnapshot
  changesMade: string
}

export interface TreatmentRecord {
  id: string
  caseId: string
  animalId: string
  treatmentName?: string
  medicationName: string
  dosage: string
  frequency: string
  route: string
  startDate?: string
  endDate?: string
  durationDays: number
  currentDay: number
  status: TreatmentStatus
  clinicalIndication: string
  instructionsForKeeper?: string
  prescribedByVet: string
  prescribedAt: string
  dispensingStatus: DispensingStatus
  dispensedBy?: string
  dispensedAt?: string
  completedAt?: string
  completedBy?: string
  completionNotes?: string
  administrationLogs: AdministrationLog[]
  updates?: TreatmentUpdateMessage[]
  historyEvents?: TreatmentHistoryEvent[]
  planUpdates?: TreatmentPlanUpdateRecord[]
}

export type FollowUpStatus = 'Pending' | 'Completed' | 'Missed'

export interface FollowUpRecord {
  id: string
  caseId: string
  animalId: string
  examinationId?: string | null
  dueDate: string // YYYY-MM-DD (local)
  dueTime: string
  reason: string
  status: FollowUpStatus
  completedAt?: string
  completedBy?: string
  vetClearanceRequired: boolean
  notes?: string
}

export type RescheduleTargetType = 'checkup' | 'follow-up'
export type RescheduleRequestStatus = 'Pending Admin Approval' | 'Approved' | 'Rejected'

export interface RescheduleRequestRecord {
  id: string
  targetType: RescheduleTargetType
  targetId: string
  animalId: string
  currentDate: string
  currentTime: string
  requestedDate: string
  requestedTime: string
  reason: string
  requestedBy: string
  requestedAt: string
  status: RescheduleRequestStatus
  reviewedBy?: string
  reviewedAt?: string
}

export type FollowUpRequestStatus = 'Pending Admin Approval' | 'Scheduled' | 'Declined'

export interface FollowUpRequestRecord {
  id: string
  animalId: string
  caseId: string
  examinationId?: string | null
  reason: string
  recommendedTimeframe: string
  notes?: string
  requestedBy: string
  requestedAt: string
  status: FollowUpRequestStatus
  confirmedFollowUpId?: string | null
  confirmedDate?: string
  confirmedTime?: string
  scheduledBy?: string
  scheduledAt?: string
}

export interface VetUser {
  id: string
  name: string
  initials: string
  email: string
  role: 'Veterinarian'
  licenseNo: string
}

export interface VetDashboardData {
  animals: AnimalRecord[]
  observationReports: ObservationReport[]
  medicalCases: MedicalCase[]
  examinations: ExaminationRecord[]
  treatments: TreatmentRecord[]
  followUps: FollowUpRecord[]
  rescheduleRequests?: RescheduleRequestRecord[]
  followUpRequests?: FollowUpRequestRecord[]
  currentVet: VetUser
  dataSource: 'api' | 'fallback'
  missingEndpoints: string[]
}
