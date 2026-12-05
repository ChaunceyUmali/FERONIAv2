export interface WeightHistoryEntry {
  date: string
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
  gender: 'Male' | 'Female'
  enclosureId: string | null
  status: 'Healthy' | 'Injured' | 'Under Observation' | 'Under Treatment' | 'Quarantine'
  image: string
  archived?: boolean
  age?: string
  currentWeightKg?: number
  weightRecordedAt?: string
  weightHistory?: WeightHistoryEntry[]
}

export interface ObservationReport {
  id: string
  animalId: string
  caseId: string | null
  concern: string
  priority: 'High' | 'Medium' | 'Normal'
  reportedByKeeper: string
  reportedAt: string
  isNew: boolean
  status: 'Pending Review' | 'Reviewed'
}

export interface MedicalCase {
  id: string
  animalId: string
  reportedConcern: string
  priority: 'High' | 'Medium' | 'Normal'
  status: 'Open' | 'Under Treatment' | 'Monitoring' | 'Cleared' | 'Closed'
  openedAt: string
  attendingVet: string
  diagnosis?: string
  sourceExaminationId?: string
  clinicalOutcome?: string
  clearedByVet?: string
  clearedAt?: string
  notes?: string
}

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
  examType: string
  scheduledDate: string
  scheduledTime: string
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled'
  requestedBy?: string
  reason?: string
  findingStatus?: 'Healthy / Stable' | 'Observation Needed' | 'Requires Treatment'
  vitals?: string
  clinicalNotes?: string
  performedBy: string
  measurements?: ExaminationMeasurements
  physicalFindings?: ExaminationPhysicalFindings
  assessment?: ExaminationAssessmentData
}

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
  priority?: 'High' | 'Medium' | 'Normal'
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
  status: 'Active' | 'Completed' | 'Discontinued'
  clinicalIndication: string
  instructionsForKeeper?: string
  prescribedByVet: string
  prescribedAt: string
  dispensingStatus: 'Pending Dispense' | 'Dispensed'
  dispensedBy?: string
  dispensedAt?: string
  completedAt?: string
  completedBy?: string
  completionNotes?: string
  administrationLogs: Array<{
    id: string
    administeredAt: string
    administeredBy: string
    doseGiven: string
    notes?: string
  }>
  updates?: TreatmentUpdateMessage[]
  historyEvents?: TreatmentHistoryEvent[]
  planUpdates?: TreatmentPlanUpdateRecord[]
}

export interface FollowUpRecord {
  id: string
  caseId: string
  animalId: string
  examinationId?: string | null
  dueDate: string
  dueTime: string
  reason: string
  status: 'Pending' | 'Completed' | 'Missed'
  completedAt?: string
  completedBy?: string
  vetClearanceRequired: boolean
  notes?: string
}

export interface RescheduleRequestRecord {
  id: string
  targetType: 'checkup' | 'follow-up'
  targetId: string
  animalId: string
  currentDate: string
  currentTime: string
  requestedDate: string
  requestedTime: string
  reason: string
  requestedBy: string
  requestedAt: string
  status: 'Pending Admin Approval' | 'Approved' | 'Rejected'
  reviewedBy?: string
  reviewedAt?: string
}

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
  status: 'Pending Admin Approval' | 'Scheduled' | 'Declined'
  confirmedFollowUpId?: string | null
  confirmedDate?: string
  confirmedTime?: string
  scheduledBy?: string
  scheduledAt?: string
}

export interface CompleteSteppedExaminationPayload {
  submissionId: string
  existingExaminationId?: string | null
  animalId: string
  caseId?: string | null
  followUpIdToComplete?: string | null
  examType: string
  scheduledDate?: string
  scheduledTime?: string
  requestedBy?: string
  reason?: string
  measurements: ExaminationMeasurements
  physicalFindings: ExaminationPhysicalFindings
  assessment: ExaminationAssessmentData
}

export interface CompleteSteppedExaminationResult {
  ok: true
  deduplicated: boolean
  examination: ExaminationRecord
  medicalCase: MedicalCase
  animal: AnimalRecord
  followUp?: FollowUpRecord | null
  treatment?: TreatmentRecord | null
}

function getLocalDateISO(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDaysISO(isoDate: string, days: number): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const currentVetName = 'Dr. Sarah Reyes'

function createInitialStore() {
  const today = getLocalDateISO(0)
  const tomorrow = getLocalDateISO(1)
  const inTwoDays = getLocalDateISO(2)
  const yesterday = getLocalDateISO(-1)
  const threeDaysAgo = getLocalDateISO(-3)
  const sevenDaysAgo = getLocalDateISO(-7)
  const tenDaysAgo = getLocalDateISO(-10)
  const thirtyDaysAgo = getLocalDateISO(-30)
  const sixtyDaysAgo = getLocalDateISO(-60)

  const animals: AnimalRecord[] = [
    {
      id: 'ANM-089',
      name: 'Haribon',
      species: 'Philippine Eagle',
      speciesType: 'Avian · Raptor',
      gender: 'Male',
      enclosureId: 'ENC-02',
      status: 'Healthy',
      age: '6 years 2 months',
      currentWeightKg: 4.85,
      weightRecordedAt: sevenDaysAgo,
      weightHistory: [
        { date: sevenDaysAgo, weightKg: 4.85, recordedBy: currentVetName, note: 'Pre-winter routine avian check' },
        { date: thirtyDaysAgo, weightKg: 4.9, recordedBy: 'Keeper M. Santos', note: 'Monthly raptor weigh-in' },
        { date: sixtyDaysAgo, weightKg: 4.82, recordedBy: currentVetName, note: 'Baseline annual weight' },
      ],
      image: 'https://images.unsplash.com/photo-1611689342806-0863700ce1e4?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-092',
      name: 'Kala',
      species: 'Reticulated Python',
      speciesType: 'Reptile · Constrictor',
      gender: 'Female',
      enclosureId: 'ENC-07',
      status: 'Under Observation',
      age: '4 years 8 months',
      currentWeightKg: 14.2,
      weightRecordedAt: threeDaysAgo,
      weightHistory: [
        { date: threeDaysAgo, weightKg: 14.2, recordedBy: 'Keeper R. Alvarez', note: 'Post-shed observation weigh-in' },
        { date: thirtyDaysAgo, weightKg: 14.4, recordedBy: currentVetName, note: 'Routine reptile check' },
        { date: sixtyDaysAgo, weightKg: 14.0, recordedBy: 'Keeper R. Alvarez', note: 'Monthly feeding log weight' },
      ],
      image: 'https://images.unsplash.com/photo-1531386151447-fd76ad50012f?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-095',
      name: 'Bantay',
      species: 'Visayan Spotted Deer',
      speciesType: 'Mammal · Cervid',
      gender: 'Male',
      enclosureId: 'ENC-01',
      status: 'Healthy',
      age: '3 years 4 months',
      currentWeightKg: 48.5,
      weightRecordedAt: sevenDaysAgo,
      weightHistory: [
        { date: sevenDaysAgo, weightKg: 48.5, recordedBy: 'Keeper J. Reyes', note: 'Monthly cervid weight tracking' },
        { date: thirtyDaysAgo, weightKg: 48.1, recordedBy: currentVetName, note: 'Routine hoof & body score check' },
        { date: sixtyDaysAgo, weightKg: 47.6, recordedBy: 'Keeper J. Reyes', note: 'Baseline seasonal weigh-in' },
      ],
      image: 'https://images.unsplash.com/photo-1484406566174-9da000fda645?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-101',
      name: 'Sari',
      species: 'Palawan Peacock-Pheasant',
      speciesType: 'Avian · Galliform',
      gender: 'Female',
      enclosureId: 'ENC-11',
      status: 'Quarantine',
      age: '2 years 1 month',
      currentWeightKg: 0.56,
      weightRecordedAt: threeDaysAgo,
      weightHistory: [
        { date: threeDaysAgo, weightKg: 0.56, recordedBy: 'Keeper M. Santos', note: 'Quarantine intake weigh-in' },
        { date: tenDaysAgo, weightKg: 0.54, recordedBy: currentVetName, note: 'Transfer intake weight' },
      ],
      image: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-104',
      name: 'Tala',
      species: 'Philippine Tarsier',
      speciesType: 'Mammal · Primate',
      gender: 'Female',
      enclosureId: 'ENC-04',
      status: 'Under Treatment',
      age: '2 years 9 months',
      currentWeightKg: 0.12,
      weightRecordedAt: threeDaysAgo,
      weightHistory: [
        { date: threeDaysAgo, weightKg: 0.12, recordedBy: currentVetName, note: 'Pre-treatment respiratory checkup' },
        { date: thirtyDaysAgo, weightKg: 0.125, recordedBy: 'Keeper J. Reyes', note: 'Nocturnal habitat weigh-in' },
      ],
      image: 'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-108',
      name: 'Rajah',
      species: 'Clouded Monitor Lizard',
      speciesType: 'Reptile · Varanid',
      gender: 'Male',
      enclosureId: null,
      status: 'Injured',
      age: '5 years 6 months',
      currentWeightKg: 3.2,
      weightRecordedAt: yesterday,
      weightHistory: [
        { date: yesterday, weightKg: 3.2, recordedBy: currentVetName, note: 'Trauma triage admission weight' },
        { date: thirtyDaysAgo, weightKg: 3.35, recordedBy: 'Keeper M. Santos', note: 'Routine enclosure weigh-in' },
        { date: sixtyDaysAgo, weightKg: 3.3, recordedBy: currentVetName, note: 'Baseline wellness weigh-in' },
      ],
      image: 'https://images.unsplash.com/photo-1504450874802-0ba2bcd9b5ae?auto=format&fit=crop&w=160&q=80',
    },
    {
      id: 'ANM-112',
      name: 'Maya',
      species: 'Brahminy Kite',
      speciesType: 'Avian · Raptor',
      gender: 'Female',
      enclosureId: 'ENC-02',
      status: 'Healthy',
      age: '3 years 11 months',
      currentWeightKg: 0.64,
      weightRecordedAt: yesterday,
      weightHistory: [
        { date: yesterday, weightKg: 0.64, recordedBy: currentVetName, note: 'Follow-up wing clearance check' },
        { date: tenDaysAgo, weightKg: 0.62, recordedBy: 'Keeper R. Alvarez', note: 'Case intake weigh-in' },
      ],
      image: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=160&q=80',
    },
  ]

  const observationReports: ObservationReport[] = [
    {
      id: 'OBS-201',
      animalId: 'ANM-108',
      caseId: 'CASE-101',
      concern: 'Forelimb laceration & reduced feeding response',
      priority: 'High',
      reportedByKeeper: 'Keeper M. Santos',
      reportedAt: `${today} 07:45 AM`,
      isNew: true,
      status: 'Pending Review',
    },
    {
      id: 'OBS-202',
      animalId: 'ANM-104',
      caseId: 'CASE-102',
      concern: 'Mild nocturnal wheezing noted during misting',
      priority: 'Medium',
      reportedByKeeper: 'Keeper J. Reyes',
      reportedAt: `${today} 08:10 AM`,
      isNew: true,
      status: 'Pending Review',
    },
    {
      id: 'OBS-203',
      animalId: 'ANM-092',
      caseId: 'CASE-103',
      concern: 'Post-shed dorsal scale abrasion check',
      priority: 'Medium',
      reportedByKeeper: 'Keeper R. Alvarez',
      reportedAt: `${yesterday} 04:30 PM`,
      isNew: false,
      status: 'Pending Review',
    },
    {
      id: 'OBS-204',
      animalId: 'ANM-101',
      caseId: 'CASE-104',
      concern: 'Quarantine appetite & droppings baseline log',
      priority: 'Normal',
      reportedByKeeper: 'Keeper M. Santos',
      reportedAt: `${yesterday} 02:15 PM`,
      isNew: false,
      status: 'Pending Review',
    },
    {
      id: 'OBS-205',
      animalId: 'ANM-089',
      caseId: null,
      concern: 'Decreased appetite and less active than usual. No visible injury.',
      priority: 'Normal',
      reportedByKeeper: 'Keeper M. Santos',
      reportedAt: `${yesterday} 08:30 AM`,
      isNew: false,
      status: 'Pending Review',
    },
    {
      id: 'OBS-206',
      animalId: 'ANM-095',
      caseId: null,
      concern: 'Slightly slower to approach morning forage; gait and alertness normal.',
      priority: 'Normal',
      reportedByKeeper: 'Keeper J. Reyes',
      reportedAt: `${yesterday} 09:45 AM`,
      isNew: false,
      status: 'Pending Review',
    },
    {
      id: 'OBS-207',
      animalId: 'ANM-112',
      caseId: null,
      concern: 'Mild resting wing droop observed briefly after perch transfer; appetite steady.',
      priority: 'Normal',
      reportedByKeeper: 'Keeper R. Alvarez',
      reportedAt: `${yesterday} 01:20 PM`,
      isNew: false,
      status: 'Pending Review',
    },
  ]

  const medicalCases: MedicalCase[] = [
    {
      id: 'CASE-101',
      animalId: 'ANM-108',
      reportedConcern: 'Forelimb laceration, reduced appetite',
      priority: 'High',
      status: 'Open',
      openedAt: yesterday,
      attendingVet: currentVetName,
      notes: 'Requires wound debridement and pain control assessment prior to enclosure transfer.',
    },
    {
      id: 'CASE-102',
      animalId: 'ANM-104',
      reportedConcern: 'Mild respiratory wheeze (Day 3 of 7)',
      priority: 'Medium',
      status: 'Under Treatment',
      openedAt: threeDaysAgo,
      attendingVet: currentVetName,
      notes: 'Responding well to nebulized antimicrobial therapy; appetite normal.',
    },
    {
      id: 'CASE-103',
      animalId: 'ANM-092',
      reportedConcern: 'Dorsal scale abrasion (Needs reassessment)',
      priority: 'Medium',
      status: 'Monitoring',
      openedAt: threeDaysAgo,
      attendingVet: currentVetName,
      notes: 'Post-shedding superficial abrasion under topical care.',
    },
    {
      id: 'CASE-104',
      animalId: 'ANM-101',
      reportedConcern: 'Quarantine intake protocol monitoring',
      priority: 'Normal',
      status: 'Monitoring',
      openedAt: threeDaysAgo,
      attendingVet: currentVetName,
      notes: 'Awaiting final avian panel clearance before release from ENC-11.',
    },
    {
      id: 'CASE-098',
      animalId: 'ANM-112',
      reportedConcern: 'Minor wing feather strain',
      priority: 'Normal',
      status: 'Cleared',
      openedAt: tenDaysAgo,
      attendingVet: currentVetName,
      clinicalOutcome: 'Full flight symmetry restored; cleared for Aviary North.',
      clearedByVet: currentVetName,
      clearedAt: yesterday,
    },
  ]

  const examinations: ExaminationRecord[] = [
    {
      id: 'EXM-401',
      caseId: null,
      animalId: 'ANM-089',
      examType: 'Routine Checkup',
      scheduledDate: today,
      scheduledTime: '09:00 AM',
      status: 'Scheduled',
      requestedBy: 'Admin',
      reason: 'Routine Checkup for Haribon — evaluate appetite & activity change',
      performedBy: currentVetName,
    },
    {
      id: 'EXM-402',
      caseId: null,
      animalId: 'ANM-095',
      examType: 'Regular Checkup',
      scheduledDate: today,
      scheduledTime: '10:30 AM',
      status: 'Scheduled',
      requestedBy: 'Admin',
      reason: 'Routine Checkup for Bantay — morning forage observation check',
      performedBy: currentVetName,
    },
    {
      id: 'EXM-403',
      caseId: null,
      animalId: 'ANM-112',
      examType: 'Periodic Health Assessment',
      scheduledDate: tomorrow,
      scheduledTime: '01:30 PM',
      status: 'Scheduled',
      requestedBy: 'Admin',
      reason: 'Routine Checkup for Maya — perch posture & wing symmetry review',
      performedBy: currentVetName,
    },
    {
      id: 'EXM-404',
      caseId: 'CASE-104',
      animalId: 'ANM-101',
      examType: 'Periodic Health Assessment',
      scheduledDate: inTwoDays,
      scheduledTime: '09:30 AM',
      status: 'Scheduled',
      requestedBy: 'Admin',
      reason: 'Quarantine intake protocol monitoring',
      performedBy: currentVetName,
    },
    {
      id: 'EXM-398',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      examType: 'Routine Checkup',
      scheduledDate: today,
      scheduledTime: '09:30 AM',
      status: 'Completed',
      requestedBy: 'Keeper J. Reyes',
      reason: 'Respiratory therapy response checkup',
      findingStatus: 'Requires Treatment',
      vitals: 'Weight 0.12 kg · Temp 37.8°C · HR 182 bpm · RR 28 breaths/min',
      clinicalNotes: 'Mild respiratory signs. Continue medication and monitor response.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 0.12,
        temperatureC: '37.8',
        heartRateBpm: '182',
        respiratoryRateBpm: '28',
      },
      physicalFindings: {
        generalAppearance: 'Alert and responsive on perch',
        bodyCondition: 'Ideal (3/5)',
        respiratory: 'Mild upper airway wheeze',
      },
      assessment: {
        overallAssessment: 'Requires Treatment',
        diagnosis: 'Respiratory Irritation',
        findingsSummary: 'Mild respiratory signs. Continue medication and monitor response.',
        treatmentPlan: {
          treatmentName: 'Respiratory Care',
          medicationName: 'Enrofloxacin Nebulization',
          dosage: '5 mg/kg',
          frequency: 'Twice daily (q12h)',
          startDate: threeDaysAgo,
          endDate: addDaysISO(threeDaysAgo, 7),
          durationDays: 7,
          instructionsForKeeper:
            'Administer nebulization session morning and evening in quiet chamber; monitor breathing effort and appetite.',
        },
      },
    },
    {
      id: 'EXM-396',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      examType: 'Emergency Assessment',
      scheduledDate: yesterday,
      scheduledTime: '04:15 PM',
      status: 'Completed',
      findingStatus: 'Requires Treatment',
      vitals: 'Weight 3.2 kg · Temp 29.4°C · HR 44 bpm · RR 16 breaths/min',
      clinicalNotes: 'Initial trauma triage; cleaned laceration and initiated analgesia.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 3.2,
        temperatureC: '29.4',
        heartRateBpm: '44',
        respiratoryRateBpm: '16',
      },
      physicalFindings: {
        generalAppearance: 'Quiet but responsive',
        bodyCondition: 'Ideal (3/5)',
        integumentOthers: 'Superficial left forelimb laceration, clean margins post-lavage',
      },
      assessment: {
        overallAssessment: 'Requires Treatment',
        diagnosis: 'Forelimb Laceration',
        findingsSummary: 'Initial trauma triage; cleaned laceration and initiated analgesia.',
      },
    },
    {
      id: 'EXM-395',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      examType: 'Follow-up Checkup',
      scheduledDate: yesterday,
      scheduledTime: '02:00 PM',
      status: 'Completed',
      findingStatus: 'Healthy / Stable',
      vitals: 'Weight 0.64 kg · Temp 40.5°C · HR 210 bpm · RR 32 breaths/min',
      clinicalNotes: 'Confirmed full recovery during follow-up examination for CASE-098.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 0.64,
        temperatureC: '40.5',
        heartRateBpm: '210',
        respiratoryRateBpm: '32',
      },
      physicalFindings: {
        generalAppearance: 'Alert, bright, and responsive',
        bodyCondition: 'Ideal (3/5)',
        skinCoatFeathers: 'Symmetrical wing extension, clean plumage',
      },
      assessment: {
        overallAssessment: 'Healthy',
        findingsSummary: 'Confirmed full recovery during follow-up examination for CASE-098.',
      },
    },
    {
      id: 'EXM-394',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      examType: 'Follow-up Checkup',
      scheduledDate: threeDaysAgo,
      scheduledTime: '10:00 AM',
      status: 'Completed',
      findingStatus: 'Requires Treatment',
      vitals: 'Weight 0.12 kg · Temp 38.0°C · HR 188 bpm · RR 30 breaths/min',
      clinicalNotes: 'Initiated nebulized antimicrobial therapy for nocturnal wheezing.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 0.12,
        temperatureC: '38.0',
        heartRateBpm: '188',
        respiratoryRateBpm: '30',
      },
      physicalFindings: {
        generalAppearance: 'Slightly subdued during daytime rest',
        respiratory: 'Mild nocturnal wheeze noted on auscultation',
      },
      assessment: {
        overallAssessment: 'Requires Treatment',
        diagnosis: 'Respiratory Irritation',
        findingsSummary: 'Initiated nebulized antimicrobial therapy for nocturnal wheezing.',
      },
    },
    {
      id: 'EXM-391',
      caseId: null,
      animalId: 'ANM-108',
      examType: 'Routine Checkup',
      scheduledDate: thirtyDaysAgo,
      scheduledTime: '11:00 AM',
      status: 'Completed',
      findingStatus: 'Healthy / Stable',
      vitals: 'Weight 3.35 kg · Temp 29.8°C · HR 42 bpm · RR 15 breaths/min',
      clinicalNotes: 'Baseline enclosure wellness examination unremarkable.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 3.35,
        temperatureC: '29.8',
        heartRateBpm: '42',
        respiratoryRateBpm: '15',
      },
      assessment: {
        overallAssessment: 'Healthy',
        findingsSummary: 'Baseline enclosure wellness examination unremarkable.',
      },
    },
    {
      id: 'EXM-390',
      caseId: null,
      animalId: 'ANM-104',
      examType: 'Initial Checkup',
      scheduledDate: thirtyDaysAgo,
      scheduledTime: '03:00 PM',
      status: 'Completed',
      findingStatus: 'Healthy / Stable',
      vitals: 'Weight 0.125 kg · Temp 37.9°C · HR 178 bpm · RR 26 breaths/min',
      clinicalNotes: 'Baseline nocturnal primate wellness checkup.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 0.125,
        temperatureC: '37.9',
        heartRateBpm: '178',
        respiratoryRateBpm: '26',
      },
      assessment: {
        overallAssessment: 'Healthy',
        findingsSummary: 'Baseline nocturnal primate wellness checkup.',
      },
    },
    {
      id: 'EXM-389',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      examType: 'Initial Checkup',
      scheduledDate: tenDaysAgo,
      scheduledTime: '09:30 AM',
      status: 'Completed',
      findingStatus: 'Requires Treatment',
      vitals: 'Weight 0.62 kg · Temp 40.6°C · HR 215 bpm · RR 34 breaths/min',
      clinicalNotes: 'Minor wing feather strain noted on intake; rest protocol initiated.',
      performedBy: currentVetName,
      measurements: {
        weightKg: 0.62,
        temperatureC: '40.6',
        heartRateBpm: '215',
        respiratoryRateBpm: '34',
      },
      assessment: {
        overallAssessment: 'Requires Treatment',
        diagnosis: 'Wing Feather Strain',
        findingsSummary: 'Minor wing feather strain noted on intake; rest protocol initiated.',
      },
    },
  ]

  const treatments: TreatmentRecord[] = [
    {
      id: 'TRT-301',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      treatmentName: 'Respiratory Care',
      medicationName: 'Enrofloxacin Nebulization',
      dosage: '5 mg/kg',
      frequency: 'Twice daily (q12h)',
      route: 'Inhalation',
      startDate: threeDaysAgo,
      endDate: addDaysISO(threeDaysAgo, 7),
      durationDays: 7,
      currentDay: 3,
      status: 'Active',
      clinicalIndication: 'Mild lower respiratory tract wheeze',
      instructionsForKeeper:
        'Administer nebulization session morning and evening in quiet chamber; monitor breathing effort and appetite.',
      prescribedByVet: currentVetName,
      prescribedAt: `${threeDaysAgo} 10:00 AM`,
      dispensingStatus: 'Dispensed',
      dispensedBy: 'Vet Pharmacy · R. Alvarez',
      dispensedAt: `${threeDaysAgo} 10:25 AM`,
      administrationLogs: [
        {
          id: 'ADM-901',
          administeredAt: `${yesterday} 08:00 AM`,
          administeredBy: 'Vet Tech M. Santos',
          doseGiven: '5 mg/kg nebulized 15 min',
          notes: 'Tolerated chamber session calmly.',
        },
        {
          id: 'ADM-902',
          administeredAt: `${today} 08:00 AM`,
          administeredBy: 'Vet Tech M. Santos',
          doseGiven: '5 mg/kg nebulized 15 min',
          notes: 'Clearer breath sounds post-session.',
        },
      ],
      updates: [
        {
          id: 'UPD-101',
          senderRole: 'Keeper',
          senderName: 'Keeper J. Reyes',
          createdAt: `${yesterday} 08:30 AM`,
          priority: 'Medium',
          message:
            'Medication given as scheduled. Appetite has slightly improved and Tala is more active during morning misting.',
          attachments: [
            {
              id: 'ATT-101',
              url: 'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=400&q=80',
              caption: 'Morning habitat observation',
            },
          ],
        },
        {
          id: 'UPD-102',
          senderRole: 'Veterinarian',
          senderName: currentVetName,
          createdAt: `${yesterday} 11:15 AM`,
          message:
            'Good progress. Continue the twice-daily nebulization and monitor nocturnal respiratory rate for further improvement.',
        },
      ],
      historyEvents: [
        {
          id: 'HIST-101',
          timestamp: `${threeDaysAgo} 10:00 AM`,
          actor: currentVetName,
          action: 'Treatment Plan Prescribed',
          details: 'Enrofloxacin Nebulization (5 mg/kg, Twice daily (q12h) for 7 days)',
        },
        {
          id: 'HIST-102',
          timestamp: `${threeDaysAgo} 10:25 AM`,
          actor: 'Vet Pharmacy · R. Alvarez',
          action: 'Medication Dispensed',
          details: 'Dispensed nebulization vials for ENC-04 care schedule',
        },
      ],
      planUpdates: [
        {
          id: 'PLAN-301-1',
          entryNumber: 1,
          updatedAt: `${threeDaysAgo} 10:00 AM`,
          updatedBy: currentVetName,
          isInitial: true,
          previousPlan: null,
          newPlan: {
            treatmentName: 'Respiratory Care',
            medicationName: 'Enrofloxacin Nebulization',
            dosage: '5 mg/kg',
            frequency: 'Twice daily (q12h)',
            startDate: threeDaysAgo,
            endDate: addDaysISO(threeDaysAgo, 7),
            durationDays: 7,
            instructionsForKeeper:
              'Administer nebulization session morning and evening in quiet chamber; monitor breathing effort and appetite.',
          },
          changesMade: 'Initial treatment plan.',
        },
      ],
    },
    {
      id: 'TRT-302',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      treatmentName: 'Wound & Pain Care',
      medicationName: 'Meloxicam Suspension',
      dosage: '0.2 mg/kg',
      frequency: 'Once daily (q24h)',
      route: 'Oral',
      startDate: yesterday,
      endDate: addDaysISO(yesterday, 5),
      durationDays: 5,
      currentDay: 1,
      status: 'Active',
      clinicalIndication: 'Forelimb soft-tissue pain & inflammation',
      instructionsForKeeper:
        'Give oral suspension once daily with morning feeding and keep forelimb dressing dry and clean.',
      prescribedByVet: currentVetName,
      prescribedAt: `${yesterday} 04:40 PM`,
      dispensingStatus: 'Dispensed',
      dispensedBy: 'Vet Pharmacy · R. Alvarez',
      dispensedAt: `${yesterday} 04:55 PM`,
      administrationLogs: [
        {
          id: 'ADM-903',
          administeredAt: `${yesterday} 05:15 PM`,
          administeredBy: currentVetName,
          doseGiven: '0.2 mg/kg PO',
        },
      ],
      updates: [
        {
          id: 'UPD-201',
          senderRole: 'Keeper',
          senderName: 'Keeper M. Santos',
          createdAt: `${today} 07:50 AM`,
          priority: 'High',
          message:
            'Forelimb bandage remains intact and clean. Rajah accepted offered prey item readily this morning.',
        },
      ],
      historyEvents: [
        {
          id: 'HIST-201',
          timestamp: `${yesterday} 04:40 PM`,
          actor: currentVetName,
          action: 'Treatment Plan Prescribed',
          details: 'Meloxicam Suspension (0.2 mg/kg, Once daily (q24h) for 5 days)',
        },
      ],
      planUpdates: [
        {
          id: 'PLAN-302-1',
          entryNumber: 1,
          updatedAt: `${yesterday} 04:40 PM`,
          updatedBy: currentVetName,
          isInitial: true,
          previousPlan: null,
          newPlan: {
            treatmentName: 'Wound & Pain Care',
            medicationName: 'Meloxicam Suspension',
            dosage: '0.2 mg/kg',
            frequency: 'Once daily (q24h)',
            startDate: yesterday,
            endDate: addDaysISO(yesterday, 5),
            durationDays: 5,
            instructionsForKeeper:
              'Give oral suspension once daily with morning feeding and keep forelimb dressing dry and clean.',
          },
          changesMade: 'Initial treatment plan.',
        },
      ],
    },
    {
      id: 'TRT-303',
      caseId: 'CASE-103',
      animalId: 'ANM-092',
      treatmentName: 'Skin Care',
      medicationName: 'Silver Sulfadiazine 1% Cream',
      dosage: 'Thin topical layer',
      frequency: 'Once daily',
      route: 'Topical',
      startDate: threeDaysAgo,
      endDate: addDaysISO(threeDaysAgo, 7),
      durationDays: 7,
      currentDay: 4,
      status: 'Active',
      clinicalIndication: 'Dorsal scale abrasion prophylaxis',
      instructionsForKeeper:
        'Apply thin topical layer over dorsal abrasion once daily after enclosure inspection; avoid excessive humidity.',
      prescribedByVet: currentVetName,
      prescribedAt: `${threeDaysAgo} 02:00 PM`,
      dispensingStatus: 'Pending Dispense',
      administrationLogs: [],
      updates: [
        {
          id: 'UPD-301',
          senderRole: 'Keeper',
          senderName: 'Keeper R. Alvarez',
          createdAt: `${yesterday} 02:10 PM`,
          priority: 'Medium',
          message:
            'Dorsal scales look dry and clean with no redness around the edges. Keeping basking spot temperature steady.',
        },
      ],
      historyEvents: [
        {
          id: 'HIST-301',
          timestamp: `${threeDaysAgo} 02:00 PM`,
          actor: currentVetName,
          action: 'Treatment Plan Prescribed',
          details: 'Silver Sulfadiazine 1% Cream (Thin topical layer, Once daily for 7 days)',
        },
      ],
      planUpdates: [
        {
          id: 'PLAN-303-1',
          entryNumber: 1,
          updatedAt: `${threeDaysAgo} 02:00 PM`,
          updatedBy: currentVetName,
          isInitial: true,
          previousPlan: null,
          newPlan: {
            treatmentName: 'Skin Care',
            medicationName: 'Silver Sulfadiazine 1% Cream',
            dosage: 'Thin topical layer',
            frequency: 'Once daily',
            startDate: threeDaysAgo,
            endDate: addDaysISO(threeDaysAgo, 7),
            durationDays: 7,
            instructionsForKeeper:
              'Apply thin topical layer over dorsal abrasion once daily after enclosure inspection; avoid excessive humidity.',
          },
          changesMade: 'Initial treatment plan.',
        },
      ],
    },
    {
      id: 'TRT-300',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      treatmentName: 'Supportive Care',
      medicationName: 'Vitamin B-Complex & Rest Protocol',
      dosage: '0.3 mL',
      frequency: 'Once daily',
      route: 'Supportive Care',
      startDate: tenDaysAgo,
      endDate: addDaysISO(tenDaysAgo, 7),
      durationDays: 7,
      currentDay: 7,
      status: 'Completed',
      clinicalIndication: 'Minor wing feather strain recovery',
      instructionsForKeeper:
        'Provide low-perch rest enclosure and administer daily supportive supplement until follow-up clearance.',
      prescribedByVet: currentVetName,
      prescribedAt: `${tenDaysAgo} 09:30 AM`,
      dispensingStatus: 'Dispensed',
      dispensedBy: 'Vet Pharmacy · R. Alvarez',
      dispensedAt: `${tenDaysAgo} 09:50 AM`,
      completedAt: `${yesterday} 02:15 PM`,
      completedBy: currentVetName,
      completionNotes: 'Full flight symmetry restored; cleared for Aviary North.',
      administrationLogs: [
        {
          id: 'ADM-899',
          administeredAt: `${threeDaysAgo} 09:00 AM`,
          administeredBy: 'Keeper R. Alvarez',
          doseGiven: '0.3 mL oral with morning feed',
        },
      ],
      updates: [
        {
          id: 'UPD-099',
          senderRole: 'Keeper',
          senderName: 'Keeper R. Alvarez',
          createdAt: `${threeDaysAgo} 09:15 AM`,
          priority: 'Normal',
          message: 'Maya is perching comfortably on upper branches with balanced wing posture.',
        },
        {
          id: 'UPD-100',
          senderRole: 'Veterinarian',
          senderName: currentVetName,
          createdAt: `${yesterday} 02:15 PM`,
          message: 'Follow-up exam confirmed full recovery. Treatment completed and cleared.',
        },
      ],
      historyEvents: [
        {
          id: 'HIST-098',
          timestamp: `${tenDaysAgo} 09:30 AM`,
          actor: currentVetName,
          action: 'Treatment Plan Prescribed',
          details: 'Vitamin B-Complex & Rest Protocol (0.3 mL, Once daily for 7 days)',
        },
        {
          id: 'HIST-099',
          timestamp: `${yesterday} 02:15 PM`,
          actor: currentVetName,
          action: 'Treatment Completed',
          details: 'Full flight symmetry restored; cleared for Aviary North.',
        },
      ],
      planUpdates: [
        {
          id: 'PLAN-300-1',
          entryNumber: 1,
          updatedAt: `${tenDaysAgo} 09:30 AM`,
          updatedBy: currentVetName,
          isInitial: true,
          previousPlan: null,
          newPlan: {
            treatmentName: 'Supportive Care',
            medicationName: 'Vitamin B-Complex & Rest Protocol',
            dosage: '0.3 mL',
            frequency: 'Once daily',
            startDate: tenDaysAgo,
            endDate: addDaysISO(tenDaysAgo, 7),
            durationDays: 7,
            instructionsForKeeper:
              'Provide low-perch rest enclosure and administer daily supportive supplement until follow-up clearance.',
          },
          changesMade: 'Initial treatment plan.',
        },
      ],
    },
  ]

  const followUps: FollowUpRecord[] = [
    {
      id: 'FUP-201',
      caseId: 'CASE-101',
      animalId: 'ANM-108',
      examinationId: 'EXM-396',
      dueDate: today,
      dueTime: '09:00 AM',
      reason: 'Reassessment – Appetite & Forelimb',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-202',
      caseId: 'CASE-102',
      animalId: 'ANM-104',
      dueDate: today,
      dueTime: '10:30 AM',
      reason: 'Follow-up – Respiratory Therapy',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-203',
      caseId: 'CASE-103',
      animalId: 'ANM-092',
      dueDate: today,
      dueTime: '01:30 PM',
      reason: 'Reassessment – Scale Healing',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-204',
      caseId: 'CASE-104',
      animalId: 'ANM-101',
      dueDate: tomorrow,
      dueTime: '09:30 AM',
      reason: 'Quarantine Exit Swab & Weight Check',
      status: 'Pending',
      vetClearanceRequired: true,
    },
    {
      id: 'FUP-199',
      caseId: 'CASE-098',
      animalId: 'ANM-112',
      examinationId: 'EXM-395',
      dueDate: yesterday,
      dueTime: '02:00 PM',
      reason: 'Final wing symmetry clearance review',
      status: 'Completed',
      completedAt: `${yesterday} 02:30 PM`,
      completedBy: currentVetName,
      vetClearanceRequired: true,
      notes: 'Cleared after veterinarian review.',
    },
  ]

  return {
    animals,
    observationReports,
    medicalCases,
    examinations,
    treatments,
    followUps,
    rescheduleRequests: [] as RescheduleRequestRecord[],
    followUpRequests: [] as FollowUpRequestRecord[],
    drafts: {} as Record<string, unknown>,
    completedSubmissions: new Map<string, CompleteSteppedExaminationResult>(),
  }
}

export const vetStore = createInitialStore()

function mapOverallAssessmentToFindingStatus(
  assessment: OverallAssessmentOption,
): 'Healthy / Stable' | 'Observation Needed' | 'Requires Treatment' {
  if (assessment === 'Healthy') return 'Healthy / Stable'
  if (assessment === 'Requires Treatment') return 'Requires Treatment'
  return 'Observation Needed'
}

function mapOverallAssessmentToCaseStatus(
  assessment: OverallAssessmentOption,
): MedicalCase['status'] {
  if (assessment === 'Healthy') return 'Cleared'
  if (assessment === 'Requires Treatment') return 'Under Treatment'
  if (assessment === 'Requires Further Examination') return 'Open'
  return 'Monitoring'
}

function mapOverallAssessmentToPriority(
  assessment: OverallAssessmentOption,
): 'High' | 'Medium' | 'Normal' {
  if (assessment === 'Requires Treatment') return 'High'
  if (assessment === 'Requires Further Examination' || assessment === 'Needs Monitoring') {
    return 'Medium'
  }
  return 'Normal'
}

function formatVitalsSummary(measurements: ExaminationMeasurements): string {
  const parts: string[] = []
  if (typeof measurements.weightKg === 'number' && Number.isFinite(measurements.weightKg)) {
    parts.push(`Weight ${measurements.weightKg} kg`)
  }
  if (measurements.temperatureC?.trim()) {
    parts.push(`Temp ${measurements.temperatureC.trim()}°C`)
  }
  if (measurements.heartRateBpm?.trim()) {
    parts.push(`HR ${measurements.heartRateBpm.trim()} bpm`)
  }
  if (measurements.respiratoryRateBpm?.trim()) {
    parts.push(`RR ${measurements.respiratoryRateBpm.trim()} breaths/min`)
  }
  return parts.join(' · ')
}

export function completeSteppedExaminationInStore(
  payload: CompleteSteppedExaminationPayload,
): CompleteSteppedExaminationResult | { ok: false; error: string } {
  const existingResult = vetStore.completedSubmissions.get(payload.submissionId)
  if (existingResult) {
    return { ...existingResult, deduplicated: true }
  }

  const animal = vetStore.animals.find((a) => a.id === payload.animalId)
  if (!animal) {
    return { ok: false, error: 'Animal record not found in FERONIA registry.' }
  }

  const today = getLocalDateISO(0)
  const findingStatus = mapOverallAssessmentToFindingStatus(payload.assessment.overallAssessment)
  const vitalsSummary = formatVitalsSummary(payload.measurements)
  const noteParts = [
    payload.assessment.diagnosis?.trim()
      ? `Diagnosis: ${payload.assessment.diagnosis.trim()}`
      : null,
    payload.assessment.findingsSummary.trim(),
    payload.assessment.additionalRemarks?.trim()
      ? `Remarks: ${payload.assessment.additionalRemarks.trim()}`
      : null,
  ].filter(Boolean)
  const combinedNotes = noteParts.join(' · ')

  let examination: ExaminationRecord | undefined
  if (payload.existingExaminationId) {
    examination = vetStore.examinations.find((e) => e.id === payload.existingExaminationId)
  }

  const examId =
    examination?.id ?? `EXM-${405 + vetStore.examinations.length}`

  // Deduplicate Medical Case creation by existing caseId OR sourceExaminationId
  const targetCaseId = examination?.caseId || payload.caseId || null
  let medicalCase =
    (targetCaseId ? vetStore.medicalCases.find((c) => c.id === targetCaseId) : undefined) ||
    vetStore.medicalCases.find((c) => c.sourceExaminationId === examId)

  const nextCaseStatus = mapOverallAssessmentToCaseStatus(
    payload.assessment.overallAssessment,
  )

  if (medicalCase) {
    medicalCase.status = nextCaseStatus
    medicalCase.diagnosis = payload.assessment.diagnosis?.trim() || medicalCase.diagnosis
    medicalCase.notes = combinedNotes || medicalCase.notes
    if (nextCaseStatus === 'Cleared') {
      medicalCase.clinicalOutcome =
        payload.assessment.findingsSummary.trim() || 'Cleared following clinical examination.'
      medicalCase.clearedByVet = currentVetName
      medicalCase.clearedAt = today
    }
  } else {
    const newCaseId = `CASE-${105 + vetStore.medicalCases.length}`
    medicalCase = {
      id: newCaseId,
      animalId: animal.id,
      reportedConcern:
        payload.assessment.diagnosis?.trim() ||
        payload.reason?.trim() ||
        `${payload.examType} clinical assessment`,
      priority: mapOverallAssessmentToPriority(payload.assessment.overallAssessment),
      status: nextCaseStatus,
      openedAt: today,
      attendingVet: currentVetName,
      diagnosis: payload.assessment.diagnosis?.trim() || undefined,
      sourceExaminationId: examId,
      notes: combinedNotes || undefined,
      clinicalOutcome:
        nextCaseStatus === 'Cleared'
          ? payload.assessment.findingsSummary.trim()
          : undefined,
      clearedByVet: nextCaseStatus === 'Cleared' ? currentVetName : undefined,
      clearedAt: nextCaseStatus === 'Cleared' ? today : undefined,
    }
    vetStore.medicalCases.unshift(medicalCase)
  }

  if (examination) {
    examination.caseId = medicalCase.id
    examination.status = 'Completed'
    examination.findingStatus = findingStatus
    examination.vitals = vitalsSummary || examination.vitals
    examination.clinicalNotes = combinedNotes || examination.clinicalNotes
    examination.measurements = payload.measurements
    examination.physicalFindings = payload.physicalFindings
    examination.assessment = payload.assessment
    examination.requestedBy = payload.requestedBy || examination.requestedBy || 'Admin'
    examination.reason = payload.reason || examination.reason
  } else {
    examination = {
      id: examId,
      caseId: medicalCase.id,
      animalId: animal.id,
      examType: payload.examType,
      scheduledDate: payload.scheduledDate || today,
      scheduledTime: payload.scheduledTime || '09:00 AM',
      status: 'Completed',
      requestedBy: payload.requestedBy || 'Admin',
      reason: payload.reason,
      findingStatus,
      vitals: vitalsSummary || undefined,
      clinicalNotes: combinedNotes || undefined,
      performedBy: currentVetName,
      measurements: payload.measurements,
      physicalFindings: payload.physicalFindings,
      assessment: payload.assessment,
    }
    vetStore.examinations.unshift(examination)
  }

  // Update read-only weight history without duplicating entries for the same exam
  if (
    typeof payload.measurements.weightKg === 'number' &&
    Number.isFinite(payload.measurements.weightKg) &&
    payload.measurements.weightKg > 0
  ) {
    animal.currentWeightKg = payload.measurements.weightKg
    animal.weightRecordedAt = today
    const existingHistory = animal.weightHistory ? [...animal.weightHistory] : []
    const alreadyLoggedForExam = existingHistory.some(
      (entry) => entry.examinationId === examination!.id,
    )
    if (!alreadyLoggedForExam) {
      existingHistory.unshift({
        date: today,
        weightKg: payload.measurements.weightKg,
        recordedBy: currentVetName,
        note: `${payload.examType} (${examination.id})`,
        examinationId: examination.id,
      })
      animal.weightHistory = existingHistory
    }
  }

  // Update animal status based on assessment when appropriate
  if (payload.assessment.overallAssessment === 'Requires Treatment') {
    animal.status = 'Under Treatment'
  } else if (
    (payload.assessment.overallAssessment === 'Needs Monitoring' ||
      payload.assessment.overallAssessment === 'Requires Further Examination') &&
    animal.status === 'Healthy'
  ) {
    animal.status = 'Under Observation'
  }

  let updatedFollowUp: FollowUpRecord | null = null
  if (payload.followUpIdToComplete) {
    const fu = vetStore.followUps.find((f) => f.id === payload.followUpIdToComplete)
    if (fu) {
      fu.status = 'Completed'
      fu.completedAt = `${today} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      fu.completedBy = currentVetName
      fu.notes = combinedNotes || fu.notes
      fu.examinationId = examination.id
      updatedFollowUp = fu
    }
  }

  let createdTreatment: TreatmentRecord | null = null
  const plan = payload.assessment.treatmentPlan
  if (
    payload.assessment.overallAssessment === 'Requires Treatment' &&
    plan &&
    plan.medicationName.trim()
  ) {
    const newTreatmentId = `TRT-${304 + vetStore.treatments.length}`
    const timestamp = `${today} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    const durationDays = Math.max(1, Number(plan.durationDays) || 5)
    const startDate = plan.startDate || today
    const endDate = plan.endDate || addDaysISO(startDate, durationDays)
    createdTreatment = {
      id: newTreatmentId,
      caseId: medicalCase.id,
      animalId: animal.id,
      treatmentName: plan.treatmentName.trim() || 'Supportive Care',
      medicationName: plan.medicationName.trim(),
      dosage: plan.dosage.trim(),
      frequency: plan.frequency.trim(),
      route: plan.treatmentName.trim() || 'Clinical Protocol',
      startDate,
      endDate,
      durationDays,
      currentDay: 1,
      status: 'Active',
      clinicalIndication: [
        plan.treatmentName.trim(),
        payload.assessment.diagnosis?.trim(),
        plan.instructionsForKeeper.trim(),
      ]
        .filter(Boolean)
        .join(' · '),
      instructionsForKeeper: plan.instructionsForKeeper.trim(),
      prescribedByVet: currentVetName,
      prescribedAt: timestamp,
      dispensingStatus: 'Pending Dispense',
      administrationLogs: [],
      updates: [],
      historyEvents: [
        {
          id: `HIST-${Date.now()}`,
          timestamp,
          actor: currentVetName,
          action: 'Treatment Plan Prescribed',
          details: `${plan.medicationName.trim()} (${plan.dosage.trim()}, ${plan.frequency.trim()} for ${durationDays} days)`,
        },
      ],
      planUpdates: [
        {
          id: `PLAN-${Date.now()}`,
          entryNumber: 1,
          updatedAt: timestamp,
          updatedBy: currentVetName,
          isInitial: true,
          previousPlan: null,
          newPlan: {
            treatmentName: plan.treatmentName.trim() || 'Supportive Care',
            medicationName: plan.medicationName.trim(),
            dosage: plan.dosage.trim(),
            frequency: plan.frequency.trim(),
            startDate,
            endDate,
            durationDays,
            instructionsForKeeper: plan.instructionsForKeeper.trim(),
          },
          changesMade: 'Initial treatment plan.',
        },
      ],
    }
    vetStore.treatments.unshift(createdTreatment)
  }

  const result: CompleteSteppedExaminationResult = {
    ok: true,
    deduplicated: false,
    examination,
    medicalCase,
    animal,
    followUp: updatedFollowUp,
    treatment: createdTreatment,
  }
  vetStore.completedSubmissions.set(payload.submissionId, result)
  return result
}

function summarizePlanChanges(
  prev: TreatmentPlanSnapshot,
  next: TreatmentPlanSnapshot,
): string {
  const diffs: string[] = []
  if (prev.medicationName !== next.medicationName) {
    diffs.push(`Changed medication from ${prev.medicationName} to ${next.medicationName}`)
  }
  if (prev.dosage !== next.dosage) {
    diffs.push(`Changed dosage from ${prev.dosage} to ${next.dosage}`)
  }
  if (prev.frequency !== next.frequency) {
    diffs.push(`Changed frequency from ${prev.frequency} to ${next.frequency}`)
  }
  if (prev.durationDays !== next.durationDays) {
    const verb = next.durationDays > prev.durationDays ? 'Extended' : 'Adjusted'
    diffs.push(`${verb} duration from ${prev.durationDays} days to ${next.durationDays} days`)
  } else if (prev.startDate !== next.startDate || prev.endDate !== next.endDate) {
    diffs.push(`Updated schedule dates (${next.startDate ?? '—'} to ${next.endDate ?? '—'})`)
  }
  if ((prev.instructionsForKeeper ?? '').trim() !== (next.instructionsForKeeper ?? '').trim()) {
    diffs.push('Updated keeper instructions')
  }
  if (diffs.length === 0) {
    return 'Reviewed and confirmed treatment plan parameters.'
  }
  return `${diffs.join('; ')}.`
}

export interface UpdateTreatmentPlanPayload {
  treatmentName?: string
  medicationName: string
  dosage: string
  frequency: string
  startDate: string
  durationDays: number
  instructionsForKeeper: string
}

export function updateTreatmentPlanInStore(
  treatmentId: string,
  payload: UpdateTreatmentPlanPayload,
): { ok: true; treatment: TreatmentRecord } | { ok: false; error: string } {
  const treatment = vetStore.treatments.find((t) => t.id === treatmentId)
  if (!treatment) {
    return { ok: false, error: 'Treatment record not found.' }
  }

  const previousPlan: TreatmentPlanSnapshot = {
    treatmentName: treatment.treatmentName,
    medicationName: treatment.medicationName,
    dosage: treatment.dosage,
    frequency: treatment.frequency,
    startDate: treatment.startDate,
    endDate: treatment.endDate,
    durationDays: treatment.durationDays,
    instructionsForKeeper: treatment.instructionsForKeeper,
  }

  const durationDays = Math.max(1, Number(payload.durationDays) || treatment.durationDays || 5)
  const startDate = payload.startDate || treatment.startDate || getLocalDateISO(0)
  const endDate = addDaysISO(startDate, durationDays)
  const timestamp = `${getLocalDateISO(0)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`

  const nextPlan: TreatmentPlanSnapshot = {
    treatmentName: payload.treatmentName?.trim() || treatment.treatmentName || 'Supportive Care',
    medicationName: payload.medicationName.trim(),
    dosage: payload.dosage.trim(),
    frequency: payload.frequency.trim(),
    startDate,
    endDate,
    durationDays,
    instructionsForKeeper: payload.instructionsForKeeper.trim(),
  }

  const existingPlanUpdates: TreatmentPlanUpdateRecord[] =
    treatment.planUpdates && treatment.planUpdates.length > 0
      ? [...treatment.planUpdates]
      : [
          {
            id: `PLAN-${treatment.id}-1`,
            entryNumber: 1,
            updatedAt: treatment.prescribedAt,
            updatedBy: treatment.prescribedByVet,
            isInitial: true,
            previousPlan: null,
            newPlan: previousPlan,
            changesMade: 'Initial treatment plan.',
          },
        ]

  const changesMade = summarizePlanChanges(previousPlan, nextPlan)
  const nextEntry: TreatmentPlanUpdateRecord = {
    id: `PLAN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entryNumber: existingPlanUpdates.length + 1,
    updatedAt: timestamp,
    updatedBy: currentVetName,
    isInitial: false,
    previousPlan,
    newPlan: nextPlan,
    changesMade,
  }

  treatment.treatmentName = nextPlan.treatmentName
  treatment.medicationName = nextPlan.medicationName
  treatment.dosage = nextPlan.dosage
  treatment.frequency = nextPlan.frequency
  treatment.startDate = startDate
  treatment.endDate = endDate
  treatment.durationDays = durationDays
  treatment.instructionsForKeeper = nextPlan.instructionsForKeeper
  treatment.clinicalIndication = nextPlan.instructionsForKeeper || treatment.clinicalIndication
  treatment.planUpdates = [...existingPlanUpdates, nextEntry]

  treatment.historyEvents = [
    ...(treatment.historyEvents ?? []),
    {
      id: `HIST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      actor: currentVetName,
      action: 'Treatment Plan Updated',
      details: `${treatment.medicationName} (${treatment.dosage}, ${treatment.frequency}, ${durationDays} days) — ${changesMade}`,
    },
  ]

  return { ok: true, treatment }
}

export interface AddTreatmentUpdatePayload {
  senderRole: TreatmentMessageRole
  senderName?: string
  priority?: 'High' | 'Medium' | 'Normal'
  message: string
  attachments?: TreatmentUpdateAttachment[]
}

export function addTreatmentUpdateInStore(
  treatmentId: string,
  payload: AddTreatmentUpdatePayload,
):
  | { ok: true; treatment: TreatmentRecord; update: TreatmentUpdateMessage }
  | { ok: false; error: string } {
  const treatment = vetStore.treatments.find((t) => t.id === treatmentId)
  if (!treatment) {
    return { ok: false, error: 'Treatment record not found.' }
  }

  const trimmedMessage = payload.message?.trim() ?? ''
  const validAttachments = (payload.attachments ?? []).filter((att) => Boolean(att.url))
  if (!trimmedMessage && validAttachments.length === 0) {
    return { ok: false, error: 'Please enter a message or attach an image.' }
  }

  const timestamp = `${getLocalDateISO(0)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  const role: TreatmentMessageRole = payload.senderRole === 'Keeper' ? 'Keeper' : 'Veterinarian'
  const resolvedSenderName =
    payload.senderName?.trim() || (role === 'Keeper' ? 'Assigned Keeper' : currentVetName)
  const resolvedPriority =
    payload.priority === 'High' || payload.priority === 'Medium' || payload.priority === 'Normal'
      ? payload.priority
      : undefined

  const newUpdate: TreatmentUpdateMessage = {
    id: `UPD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderRole: role,
    senderName: resolvedSenderName,
    createdAt: timestamp,
    ...(role === 'Keeper' && resolvedPriority ? { priority: resolvedPriority } : {}),
    message: trimmedMessage,
    attachments: validAttachments.length > 0 ? validAttachments : undefined,
  }

  treatment.updates = [...(treatment.updates ?? []), newUpdate]
  treatment.historyEvents = [
    ...(treatment.historyEvents ?? []),
    {
      id: `HIST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      actor: `${role} (${resolvedSenderName})`,
      action: role === 'Keeper' ? 'Keeper Observation Sent' : 'Veterinarian Comment Added',
      details:
        trimmedMessage ||
        `Attached ${validAttachments.length} photo${validAttachments.length > 1 ? 's' : ''}`,
    },
  ]

  return { ok: true, treatment, update: newUpdate }
}

export interface CompleteTreatmentPayload {
  completionNotes?: string
}

export function completeTreatmentInStore(
  treatmentId: string,
  payload: CompleteTreatmentPayload = {},
):
  | {
      ok: true
      treatment: TreatmentRecord
      medicalCase?: MedicalCase | null
      animal?: AnimalRecord | null
    }
  | { ok: false; error: string } {
  const treatment = vetStore.treatments.find((t) => t.id === treatmentId)
  if (!treatment) {
    return { ok: false, error: 'Treatment record not found.' }
  }

  const today = getLocalDateISO(0)
  const timestamp = `${today} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  const notes = payload.completionNotes?.trim() || 'Treatment completed by attending veterinarian.'

  treatment.status = 'Completed'
  treatment.completedAt = timestamp
  treatment.completedBy = currentVetName
  treatment.completionNotes = notes
  treatment.currentDay = treatment.durationDays
  treatment.historyEvents = [
    ...(treatment.historyEvents ?? []),
    {
      id: `HIST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      actor: currentVetName,
      action: 'Treatment Completed',
      details: notes,
    },
  ]

  const linkedCase = vetStore.medicalCases.find((c) => c.id === treatment.caseId) ?? null
  const remainingActiveForCase = vetStore.treatments.some(
    (t) => t.caseId === treatment.caseId && t.id !== treatment.id && t.status === 'Active',
  )
  if (linkedCase && !remainingActiveForCase && linkedCase.status === 'Under Treatment') {
    linkedCase.status = 'Cleared'
    linkedCase.clinicalOutcome = notes
    linkedCase.clearedByVet = currentVetName
    linkedCase.clearedAt = today
  }

  const animal = vetStore.animals.find((a) => a.id === treatment.animalId) ?? null
  const remainingActiveForAnimal = vetStore.treatments.some(
    (t) => t.animalId === treatment.animalId && t.id !== treatment.id && t.status === 'Active',
  )
  const remainingOpenCases = vetStore.medicalCases.some(
    (c) =>
      c.animalId === treatment.animalId &&
      c.status !== 'Cleared' &&
      c.status !== 'Closed',
  )
  if (animal && !remainingActiveForAnimal && !remainingOpenCases && animal.status === 'Under Treatment') {
    animal.status = 'Healthy'
  }

  return { ok: true, treatment, medicalCase: linkedCase, animal }
}

export interface CreateRescheduleRequestPayload {
  targetType: 'checkup' | 'follow-up'
  targetId: string
  requestedDate: string
  requestedTime: string
  reason: string
}

export function createRescheduleRequestInStore(
  payload: CreateRescheduleRequestPayload,
): { ok: true; request: RescheduleRequestRecord } | { ok: false; error: string } {
  const requestedDate = payload.requestedDate?.trim()
  const requestedTime = payload.requestedTime?.trim()
  const reason = payload.reason?.trim()

  if (!requestedDate || !requestedTime || !reason) {
    return {
      ok: false,
      error: 'Preferred date, preferred time, and reason for reschedule are required.',
    }
  }

  let animalId = ''
  let currentDate = ''
  let currentTime = ''

  if (payload.targetType === 'checkup') {
    const exam = vetStore.examinations.find((e) => e.id === payload.targetId)
    if (!exam) {
      return { ok: false, error: 'Checkup record not found.' }
    }
    animalId = exam.animalId
    currentDate = exam.scheduledDate
    currentTime = exam.scheduledTime
  } else {
    const fu = vetStore.followUps.find((f) => f.id === payload.targetId)
    if (!fu) {
      return { ok: false, error: 'Follow-up record not found.' }
    }
    animalId = fu.animalId
    currentDate = fu.dueDate
    currentTime = fu.dueTime
  }

  const today = getLocalDateISO(0)
  const timestamp = `${today} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  const newRequest: RescheduleRequestRecord = {
    id: `RSC-${101 + vetStore.rescheduleRequests.length}`,
    targetType: payload.targetType,
    targetId: payload.targetId,
    animalId,
    currentDate,
    currentTime,
    requestedDate,
    requestedTime,
    reason,
    requestedBy: currentVetName,
    requestedAt: timestamp,
    status: 'Pending Admin Approval',
  }

  vetStore.rescheduleRequests.unshift(newRequest)
  return { ok: true, request: newRequest }
}

export interface ApproveRescheduleRequestPayload {
  confirmedDate?: string
  confirmedTime?: string
  reviewedBy?: string
}

export function approveRescheduleRequestInStore(
  requestId: string,
  payload: ApproveRescheduleRequestPayload = {},
):
  | {
      ok: true
      request: RescheduleRequestRecord
      examination?: ExaminationRecord | null
      followUp?: FollowUpRecord | null
    }
  | { ok: false; error: string } {
  const reqRecord = vetStore.rescheduleRequests.find((r) => r.id === requestId)
  if (!reqRecord) {
    return { ok: false, error: 'Reschedule request not found.' }
  }

  const finalDate = payload.confirmedDate?.trim() || reqRecord.requestedDate
  const finalTime = payload.confirmedTime?.trim() || reqRecord.requestedTime
  const timestamp = `${getLocalDateISO(0)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`

  reqRecord.status = 'Approved'
  reqRecord.reviewedBy = payload.reviewedBy?.trim() || 'Admin'
  reqRecord.reviewedAt = timestamp

  let updatedExam: ExaminationRecord | null = null
  let updatedFollowUp: FollowUpRecord | null = null

  if (reqRecord.targetType === 'checkup') {
    const exam = vetStore.examinations.find((e) => e.id === reqRecord.targetId) ?? null
    if (exam) {
      exam.scheduledDate = finalDate
      exam.scheduledTime = finalTime
      updatedExam = exam
    }
  } else {
    const fu = vetStore.followUps.find((f) => f.id === reqRecord.targetId) ?? null
    if (fu) {
      fu.dueDate = finalDate
      fu.dueTime = finalTime
      if (fu.status === 'Missed') {
        fu.status = 'Pending'
      }
      updatedFollowUp = fu
    }
  }

  return { ok: true, request: reqRecord, examination: updatedExam, followUp: updatedFollowUp }
}

export interface CreateFollowUpRequestPayload {
  animalId: string
  caseId: string
  examinationId?: string | null
  reason: string
  recommendedTimeframe: string
  notes?: string
}

export function createFollowUpRequestInStore(
  payload: CreateFollowUpRequestPayload,
): { ok: true; request: FollowUpRequestRecord } | { ok: false; error: string } {
  const reason = payload.reason?.trim()
  const recommendedTimeframe = payload.recommendedTimeframe?.trim()
  if (!payload.animalId || !payload.caseId || !reason || !recommendedTimeframe) {
    return {
      ok: false,
      error: 'Animal, medical case, follow-up reason, and recommended timeframe are required.',
    }
  }

  const animalExists = vetStore.animals.some((a) => a.id === payload.animalId)
  if (!animalExists) {
    return { ok: false, error: 'Animal record not found.' }
  }

  const timestamp = `${getLocalDateISO(0)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  const newRequest: FollowUpRequestRecord = {
    id: `FUR-${101 + vetStore.followUpRequests.length}`,
    animalId: payload.animalId,
    caseId: payload.caseId,
    examinationId: payload.examinationId ?? null,
    reason,
    recommendedTimeframe,
    notes: payload.notes?.trim() || undefined,
    requestedBy: currentVetName,
    requestedAt: timestamp,
    status: 'Pending Admin Approval',
  }

  vetStore.followUpRequests.unshift(newRequest)
  return { ok: true, request: newRequest }
}

export interface ScheduleFollowUpRequestPayload {
  dueDate: string
  dueTime: string
  scheduledBy?: string
}

export function scheduleFollowUpRequestInStore(
  requestId: string,
  payload: ScheduleFollowUpRequestPayload,
):
  | { ok: true; request: FollowUpRequestRecord; followUp: FollowUpRecord }
  | { ok: false; error: string } {
  const reqRecord = vetStore.followUpRequests.find((r) => r.id === requestId)
  if (!reqRecord) {
    return { ok: false, error: 'Follow-up request not found.' }
  }

  const dueDate = payload.dueDate?.trim()
  const dueTime = payload.dueTime?.trim()
  if (!dueDate || !dueTime) {
    return { ok: false, error: 'Confirmed due date and time are required to schedule follow-up.' }
  }

  const timestamp = `${getLocalDateISO(0)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  const newFollowUp: FollowUpRecord = {
    id: `FUP-${205 + vetStore.followUps.length}`,
    caseId: reqRecord.caseId,
    animalId: reqRecord.animalId,
    examinationId: reqRecord.examinationId ?? null,
    dueDate,
    dueTime,
    reason: reqRecord.reason,
    status: 'Pending',
    vetClearanceRequired: true,
    notes: reqRecord.notes,
  }

  vetStore.followUps.unshift(newFollowUp)
  reqRecord.status = 'Scheduled'
  reqRecord.confirmedFollowUpId = newFollowUp.id
  reqRecord.confirmedDate = dueDate
  reqRecord.confirmedTime = dueTime
  reqRecord.scheduledBy = payload.scheduledBy?.trim() || 'Admin'
  reqRecord.scheduledAt = timestamp

  return { ok: true, request: reqRecord, followUp: newFollowUp }
}
