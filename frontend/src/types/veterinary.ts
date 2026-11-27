export type AnimalStatus =
  | 'Healthy'
  | 'Injured'
  | 'Under Observation'
  | 'Under Treatment'
  | 'Quarantine'

export type AnimalGender = 'Male' | 'Female'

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
  clinicalOutcome?: string
  clearedByVet?: string
  clearedAt?: string
  notes?: string
}

export type ExamType =
  | 'Routine Checkup'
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

export interface ExaminationRecord {
  id: string
  caseId: string | null
  animalId: string
  examType: ExamType
  scheduledDate: string // YYYY-MM-DD (local)
  scheduledTime: string // e.g. '09:00 AM'
  status: ExamStatus
  findingStatus?: FindingStatus
  vitals?: string
  clinicalNotes?: string
  performedBy: string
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

export interface TreatmentRecord {
  id: string
  caseId: string
  animalId: string
  medicationName: string
  dosage: string
  frequency: string
  route: string
  durationDays: number
  currentDay: number
  status: TreatmentStatus
  clinicalIndication: string
  prescribedByVet: string
  prescribedAt: string
  dispensingStatus: DispensingStatus
  dispensedBy?: string
  dispensedAt?: string
  administrationLogs: AdministrationLog[]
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
  currentVet: VetUser
  dataSource: 'api' | 'fallback'
  missingEndpoints: string[]
}
