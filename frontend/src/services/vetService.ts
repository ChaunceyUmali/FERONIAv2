import { buildVetFallbackData } from '../data/vetFallbackData'
import type {
  AnimalRecord,
  ExamType,
  ExaminationAssessmentData,
  ExaminationMeasurements,
  ExaminationPhysicalFindings,
  ExaminationRecord,
  FollowUpRecord,
  FollowUpRequestRecord,
  MedicalCase,
  RescheduleRequestRecord,
  RescheduleTargetType,
  TreatmentMessageRole,
  TreatmentRecord,
  TreatmentUpdateAttachment,
  TreatmentUpdateMessage,
  VetDashboardData,
} from '../types/veterinary'

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

const EXPECTED_ENDPOINTS = [
  '/api/animals',
  '/api/vet/observations',
  '/api/vet/cases',
  '/api/vet/examinations',
  '/api/vet/treatments',
  '/api/vet/follow-ups',
]

async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 2500,
): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return (await response.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

export interface CompleteSteppedExaminationPayload {
  submissionId: string
  existingExaminationId?: string | null
  animalId: string
  caseId?: string | null
  followUpIdToComplete?: string | null
  examType: ExamType | string
  scheduledDate?: string
  scheduledTime?: string
  requestedBy?: string
  reason?: string
  measurements: ExaminationMeasurements
  physicalFindings: ExaminationPhysicalFindings
  assessment: ExaminationAssessmentData
}

export interface CompleteSteppedExaminationResponse {
  ok: boolean
  deduplicated?: boolean
  error?: string
  examination?: ExaminationRecord
  medicalCase?: MedicalCase
  animal?: AnimalRecord
  followUp?: FollowUpRecord | null
  treatment?: TreatmentRecord | null
}

/**
 * Loads veterinary dashboard data from the FERONIA backend API when available.
 * If backend endpoints do not exist yet, falls back cleanly to an isolated
 * fallback dataset built from FERONIA's existing Animal Management records.
 */
export async function fetchVetDashboardData(): Promise<VetDashboardData> {
  try {
    const [
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
      rescheduleRequests,
      followUpRequests,
    ] = await Promise.all([
      fetchJsonWithTimeout<VetDashboardData['animals']>(`${API_BASE_URL}/api/animals`),
      fetchJsonWithTimeout<VetDashboardData['observationReports']>(
        `${API_BASE_URL}/api/vet/observations`,
      ),
      fetchJsonWithTimeout<VetDashboardData['medicalCases']>(`${API_BASE_URL}/api/vet/cases`),
      fetchJsonWithTimeout<VetDashboardData['examinations']>(
        `${API_BASE_URL}/api/vet/examinations`,
      ),
      fetchJsonWithTimeout<VetDashboardData['treatments']>(`${API_BASE_URL}/api/vet/treatments`),
      fetchJsonWithTimeout<VetDashboardData['followUps']>(`${API_BASE_URL}/api/vet/follow-ups`),
      fetchJsonWithTimeout<RescheduleRequestRecord[]>(
        `${API_BASE_URL}/api/vet/reschedule-requests`,
      ).catch(() => []),
      fetchJsonWithTimeout<FollowUpRequestRecord[]>(
        `${API_BASE_URL}/api/vet/follow-up-requests`,
      ).catch(() => []),
    ])

    const fallbackBase = buildVetFallbackData([])
    return {
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
      rescheduleRequests,
      followUpRequests,
      currentVet: fallbackBase.currentVet,
      dataSource: 'api',
      missingEndpoints: [],
    }
  } catch {
    return buildVetFallbackData(EXPECTED_ENDPOINTS)
  }
}

export async function postCompleteSteppedExamination(
  payload: CompleteSteppedExaminationPayload,
): Promise<CompleteSteppedExaminationResponse> {
  return fetchJsonWithTimeout<CompleteSteppedExaminationResponse>(
    `${API_BASE_URL}/api/vet/examinations/complete`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    4000,
  )
}

export async function patchExaminationRecord(
  examId: string,
  updates: Partial<ExaminationRecord>,
): Promise<void> {
  await fetchJsonWithTimeout(
    `${API_BASE_URL}/api/vet/examinations/${encodeURIComponent(examId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    },
  )
}

export async function patchObservationReviewed(observationId: string): Promise<void> {
  await fetchJsonWithTimeout(
    `${API_BASE_URL}/api/vet/observations/${encodeURIComponent(observationId)}/review`,
    { method: 'PATCH' },
  )
}

export async function patchFollowUpRecord(
  followUpId: string,
  updates: Partial<FollowUpRecord>,
): Promise<void> {
  await fetchJsonWithTimeout(
    `${API_BASE_URL}/api/vet/follow-ups/${encodeURIComponent(followUpId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    },
  )
}

export async function syncExaminationDraft(draftKey: string, draft: unknown): Promise<void> {
  await fetchJsonWithTimeout(
    `${API_BASE_URL}/api/vet/drafts/${encodeURIComponent(draftKey)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    },
  )
}

export async function clearRemoteExaminationDraft(draftKey: string): Promise<void> {
  await fetchJsonWithTimeout(
    `${API_BASE_URL}/api/vet/drafts/${encodeURIComponent(draftKey)}`,
    { method: 'DELETE' },
  )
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

export async function patchTreatmentPlan(
  treatmentId: string,
  payload: UpdateTreatmentPlanPayload,
): Promise<{ ok: boolean; treatment?: TreatmentRecord; error?: string }> {
  return fetchJsonWithTimeout<{ ok: boolean; treatment?: TreatmentRecord; error?: string }>(
    `${API_BASE_URL}/api/vet/treatments/${encodeURIComponent(treatmentId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
}

export interface AddTreatmentUpdatePayload {
  senderRole: TreatmentMessageRole
  senderName?: string
  message: string
  attachments?: TreatmentUpdateAttachment[]
}

export async function postTreatmentUpdate(
  treatmentId: string,
  payload: AddTreatmentUpdatePayload,
): Promise<{
  ok: boolean
  treatment?: TreatmentRecord
  update?: TreatmentUpdateMessage
  error?: string
}> {
  return fetchJsonWithTimeout<{
    ok: boolean
    treatment?: TreatmentRecord
    update?: TreatmentUpdateMessage
    error?: string
  }>(
    `${API_BASE_URL}/api/vet/treatments/${encodeURIComponent(treatmentId)}/updates`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    6000,
  )
}

export async function postCompleteTreatment(
  treatmentId: string,
  completionNotes?: string,
): Promise<{
  ok: boolean
  treatment?: TreatmentRecord
  medicalCase?: MedicalCase | null
  animal?: AnimalRecord | null
  error?: string
}> {
  return fetchJsonWithTimeout<{
    ok: boolean
    treatment?: TreatmentRecord
    medicalCase?: MedicalCase | null
    animal?: AnimalRecord | null
    error?: string
  }>(
    `${API_BASE_URL}/api/vet/treatments/${encodeURIComponent(treatmentId)}/complete`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completionNotes }),
    },
  )
}

export interface CreateRescheduleRequestPayload {
  targetType: RescheduleTargetType
  targetId: string
  requestedDate: string
  requestedTime: string
  reason: string
}

export async function postRescheduleRequest(
  payload: CreateRescheduleRequestPayload,
): Promise<{ ok: boolean; request?: RescheduleRequestRecord; error?: string }> {
  const endpoint =
    payload.targetType === 'checkup'
      ? `${API_BASE_URL}/api/vet/examinations/${encodeURIComponent(payload.targetId)}/reschedule-request`
      : `${API_BASE_URL}/api/vet/follow-ups/${encodeURIComponent(payload.targetId)}/reschedule-request`

  return fetchJsonWithTimeout<{ ok: boolean; request?: RescheduleRequestRecord; error?: string }>(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestedDate: payload.requestedDate,
        requestedTime: payload.requestedTime,
        reason: payload.reason,
      }),
    },
  )
}

export interface CreateFollowUpRequestPayload {
  animalId: string
  caseId: string
  examinationId?: string | null
  reason: string
  recommendedTimeframe: string
  notes?: string
}

export async function postFollowUpRequest(
  payload: CreateFollowUpRequestPayload,
): Promise<{ ok: boolean; request?: FollowUpRequestRecord; error?: string }> {
  return fetchJsonWithTimeout<{ ok: boolean; request?: FollowUpRequestRecord; error?: string }>(
    `${API_BASE_URL}/api/vet/follow-up-requests`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
}
