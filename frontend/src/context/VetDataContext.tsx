import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  createContext,
  type ReactNode,
} from 'react'
import { getLocalDateISO } from '../data/vetFallbackData'
import {
  fetchVetDashboardData,
  patchExaminationRecord,
  patchFollowUpRecord,
  patchObservationReviewed,
  patchTreatmentPlan,
  postCompleteSteppedExamination,
  postCompleteTreatment,
  postFollowUpRequest,
  postRescheduleRequest,
  postTreatmentUpdate,
  type AddTreatmentUpdatePayload,
  type CompleteSteppedExaminationPayload,
  type CreateFollowUpRequestPayload,
  type CreateRescheduleRequestPayload,
  type UpdateTreatmentPlanPayload,
} from '../services/vetService'
import type {
  AnimalRecord,
  AnimalStatus,
  AttentionPriority,
  ExamStatus,
  ExamType,
  ExaminationRecord,
  FindingStatus,
  FollowUpRecord,
  FollowUpRequestRecord,
  MedicalCase,
  MedicalCaseStatus,
  ObservationReport,
  RescheduleRequestRecord,
  TreatmentRecord,
  VetDashboardData,
} from '../types/veterinary'

export interface NewExaminationInput {
  animalId: string
  caseId: string | null
  openNewCase: boolean
  reportedConcern?: string
  priority?: AttentionPriority
  examType: ExamType
  scheduledDate: string
  scheduledTime: string
  status: ExamStatus
  findingStatus?: FindingStatus
  vitals?: string
  clinicalNotes?: string
}

export interface NewPrescriptionInput {
  caseId: string
  animalId: string
  medicationName: string
  dosage: string
  frequency: string
  route: string
  durationDays: number
  clinicalIndication: string
}

interface VetSummaryCounts {
  observationReports: number
  newObservationsCount: number
  assignedCheckups: number
  pendingFollowUps: number
  followUpsDueToday: number
  underTreatment: number
}

interface VetDataContextValue {
  data: VetDashboardData | null
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  todayISO: string
  summaryCounts: VetSummaryCounts
  pendingObservations: Array<{
    observation: ObservationReport
    animal: AnimalRecord
  }>
  assignedCheckups: Array<{
    examination: ExaminationRecord
    animal: AnimalRecord
  }>
  todaysFollowUps: Array<{
    followUp: FollowUpRecord
    animal: AnimalRecord
  }>
  attentionCases: Array<{
    medicalCase: MedicalCase
    animal: AnimalRecord
  }>
  activeTreatments: Array<{
    treatment: TreatmentRecord
    animal: AnimalRecord
  }>
  getAnimalById: (animalId: string) => AnimalRecord | undefined
  markObservationReviewed: (observationId: string) => void
  createExamination: (input: NewExaminationInput) => { ok: boolean; error?: string; examId?: string }
  updateExamination: (
    examId: string,
    updates: Partial<
      Pick<
        ExaminationRecord,
        'status' | 'findingStatus' | 'vitals' | 'clinicalNotes' | 'scheduledDate' | 'scheduledTime'
      >
    >,
  ) => void
  rescheduleFollowUp: (followUpId: string, dueDate: string, dueTime: string) => void
  completeSteppedExamination: (
    payload: CompleteSteppedExaminationPayload,
  ) => Promise<{
    ok: boolean
    error?: string
    examinationId?: string
    medicalCaseId?: string
    deduplicated?: boolean
  }>
  authorizePrescription: (input: NewPrescriptionInput) => { ok: boolean; error?: string }
  dispenseMedication: (treatmentId: string, dispensedBy?: string) => void
  recordAdministration: (
    treatmentId: string,
    doseGiven: string,
    administeredBy?: string,
    notes?: string,
  ) => { ok: boolean; error?: string }
  completeFollowUp: (followUpId: string, notes?: string) => void
  determineClinicalOutcome: (
    caseId: string,
    outcome: string,
    newStatus: Extract<MedicalCaseStatus, 'Cleared' | 'Closed'>,
    nextAnimalStatus?: AnimalStatus,
  ) => { ok: boolean; error?: string }
  updateTreatmentPlan: (
    treatmentId: string,
    payload: UpdateTreatmentPlanPayload,
  ) => Promise<{ ok: boolean; error?: string }>
  addTreatmentUpdate: (
    treatmentId: string,
    payload: AddTreatmentUpdatePayload,
  ) => Promise<{ ok: boolean; error?: string }>
  completeTreatment: (
    treatmentId: string,
    completionNotes?: string,
  ) => Promise<{ ok: boolean; error?: string }>
  requestReschedule: (
    payload: CreateRescheduleRequestPayload,
  ) => Promise<{ ok: boolean; request?: RescheduleRequestRecord; error?: string }>
  requestFollowUp: (
    payload: CreateFollowUpRequestPayload,
  ) => Promise<{ ok: boolean; request?: FollowUpRequestRecord; error?: string }>
}

const VetDataContext = createContext<VetDataContextValue | null>(null)

const PRIORITY_RANK: Record<AttentionPriority, number> = {
  High: 0,
  Medium: 1,
  Normal: 2,
}

export function VetDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<VetDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const todayISO = getLocalDateISO(0)
  const completedSubmissionIdsRef = useRef<Map<string, { examinationId: string; medicalCaseId: string }>>(new Map())

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchVetDashboardData()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load veterinary data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchVetDashboardData()
      .then((result) => {
        if (active) {
          setData(result)
          setError(null)
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load veterinary data.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const getAnimalById = useCallback(
    (animalId: string) => data?.animals.find((a) => a.id === animalId),
    [data],
  )

  const pendingObservations = useMemo(() => {
    if (!data) return []
    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    return data.observationReports
      .filter((obs) => obs.status === 'Pending Review')
      .map((obs) => ({
        observation: obs,
        animal: animalMap.get(obs.animalId),
      }))
      .filter((item): item is { observation: ObservationReport; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )
      .sort((a, b) => PRIORITY_RANK[a.observation.priority] - PRIORITY_RANK[b.observation.priority])
  }, [data])

  const assignedCheckups = useMemo(() => {
    if (!data) return []
    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    return data.examinations
      .filter((ex) => ex.status === 'Scheduled' || ex.status === 'In Progress')
      .map((ex) => ({
        examination: ex,
        animal: animalMap.get(ex.animalId),
      }))
      .filter((item): item is { examination: ExaminationRecord; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )
      .sort((a, b) => {
        const dateCmp = a.examination.scheduledDate.localeCompare(b.examination.scheduledDate)
        if (dateCmp !== 0) return dateCmp
        return a.examination.scheduledTime.localeCompare(b.examination.scheduledTime)
      })
  }, [data])

  const todaysFollowUps = useMemo(() => {
    if (!data) return []
    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    return data.followUps
      .filter((fu) => fu.dueDate === todayISO && fu.status === 'Pending')
      .map((fu) => ({
        followUp: fu,
        animal: animalMap.get(fu.animalId),
      }))
      .filter((item): item is { followUp: FollowUpRecord; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )
      .sort((a, b) => a.followUp.dueTime.localeCompare(b.followUp.dueTime))
  }, [data, todayISO])

  const attentionCases = useMemo(() => {
    if (!data) return []
    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    return data.medicalCases
      .filter((mc) => mc.status !== 'Cleared' && mc.status !== 'Closed')
      .map((mc) => ({
        medicalCase: mc,
        animal: animalMap.get(mc.animalId),
      }))
      .filter((item): item is { medicalCase: MedicalCase; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )
      .sort((a, b) => PRIORITY_RANK[a.medicalCase.priority] - PRIORITY_RANK[b.medicalCase.priority])
  }, [data])

  const activeTreatments = useMemo(() => {
    if (!data) return []
    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    return data.treatments
      .filter((t) => t.status === 'Active')
      .map((t) => ({
        treatment: t,
        animal: animalMap.get(t.animalId),
      }))
      .filter((item): item is { treatment: TreatmentRecord; animal: AnimalRecord } =>
        Boolean(item.animal),
      )
  }, [data])

  const summaryCounts = useMemo<VetSummaryCounts>(() => {
    if (!data) {
      return {
        observationReports: 0,
        newObservationsCount: 0,
        assignedCheckups: 0,
        pendingFollowUps: 0,
        followUpsDueToday: 0,
        underTreatment: 0,
      }
    }

    const newObservationsCount = pendingObservations.filter(
      (item) => item.observation.isNew,
    ).length

    const pendingFollowUpsList = data.followUps.filter((f) => f.status === 'Pending')
    const followUpsDueToday = pendingFollowUpsList.filter((f) => f.dueDate === todayISO).length

    const underTreatmentAnimalIds = new Set(
      data.treatments.filter((t) => t.status === 'Active').map((t) => t.animalId),
    )

    return {
      observationReports: pendingObservations.length,
      newObservationsCount,
      assignedCheckups: assignedCheckups.length,
      pendingFollowUps: pendingFollowUpsList.length,
      followUpsDueToday,
      underTreatment: underTreatmentAnimalIds.size,
    }
  }, [data, pendingObservations, assignedCheckups, todayISO])

  const markObservationReviewed = useCallback((observationId: string) => {
    setData((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        observationReports: prev.observationReports.map((obs) =>
          obs.id === observationId ? { ...obs, status: 'Reviewed', isNew: false } : obs,
        ),
      }
    })
    void patchObservationReviewed(observationId).catch(() => {})
  }, [])

  const createExamination = useCallback(
    (input: NewExaminationInput) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      const animalExists = data.animals.some((a) => a.id === input.animalId)
      if (!animalExists) {
        return { ok: false, error: 'Selected animal does not exist in Animal Management.' }
      }

      let resolvedCaseId = input.caseId
      let newCase: MedicalCase | null = null

      if (input.openNewCase) {
        if (!input.reportedConcern?.trim()) {
          return { ok: false, error: 'Reported concern is required when opening a medical case.' }
        }
        resolvedCaseId = `CASE-${105 + data.medicalCases.length}`
        newCase = {
          id: resolvedCaseId,
          animalId: input.animalId,
          reportedConcern: input.reportedConcern.trim(),
          priority: input.priority || 'Medium',
          status:
            input.findingStatus === 'Requires Treatment' ? 'Under Treatment' : 'Open',
          openedAt: todayISO,
          attendingVet: data.currentVet.name,
          notes: input.clinicalNotes?.trim() || undefined,
        }
      }

      const newExamId = `EXM-${405 + data.examinations.length}`
      const newExam: ExaminationRecord = {
        id: newExamId,
        caseId: resolvedCaseId,
        animalId: input.animalId,
        examType: input.examType,
        scheduledDate: input.scheduledDate || todayISO,
        scheduledTime: input.scheduledTime || '04:00 PM',
        status: input.status,
        findingStatus: input.findingStatus,
        vitals: input.vitals?.trim() || undefined,
        clinicalNotes: input.clinicalNotes?.trim() || undefined,
        performedBy: data.currentVet.name,
      }

      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          medicalCases: newCase ? [newCase, ...prev.medicalCases] : prev.medicalCases,
          examinations: [newExam, ...prev.examinations],
          animals:
            newCase && input.findingStatus === 'Requires Treatment'
              ? prev.animals.map((a) =>
                  a.id === input.animalId ? { ...a, status: 'Under Treatment' } : a,
                )
              : newCase
                ? prev.animals.map((a) =>
                    a.id === input.animalId && a.status === 'Healthy'
                      ? { ...a, status: 'Under Observation' }
                      : a,
                  )
                : prev.animals,
        }
      })

      return { ok: true, examId: newExamId }
    },
    [data, todayISO],
  )

  const updateExamination = useCallback(
    (
      examId: string,
      updates: Partial<
        Pick<
          ExaminationRecord,
          'status' | 'findingStatus' | 'vitals' | 'clinicalNotes' | 'scheduledDate' | 'scheduledTime'
        >
      >,
    ) => {
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          examinations: prev.examinations.map((ex) =>
            ex.id === examId ? { ...ex, ...updates } : ex,
          ),
        }
      })
      void patchExaminationRecord(examId, updates).catch(() => {})
    },
    [],
  )

  const rescheduleFollowUp = useCallback(
    (followUpId: string, dueDate: string, dueTime: string) => {
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          followUps: prev.followUps.map((fu) =>
            fu.id === followUpId
              ? {
                  ...fu,
                  dueDate,
                  dueTime,
                  status: fu.status === 'Missed' ? 'Pending' : fu.status,
                }
              : fu,
          ),
        }
      })
      void patchFollowUpRecord(followUpId, { dueDate, dueTime }).catch(() => {})
    },
    [],
  )

  const completeSteppedExamination = useCallback(
    async (payload: CompleteSteppedExaminationPayload) => {
      if (!data) {
        return { ok: false, error: 'Veterinary data not loaded.' }
      }

      const cached = completedSubmissionIdsRef.current.get(payload.submissionId)
      if (cached) {
        return {
          ok: true,
          deduplicated: true,
          examinationId: cached.examinationId,
          medicalCaseId: cached.medicalCaseId,
        }
      }

      if (data.dataSource === 'api') {
        try {
          const response = await postCompleteSteppedExamination(payload)
          if (response.ok && response.examination && response.medicalCase && response.animal) {
            const { examination, medicalCase, animal, followUp, treatment } = response
            completedSubmissionIdsRef.current.set(payload.submissionId, {
              examinationId: examination.id,
              medicalCaseId: medicalCase.id,
            })
            setData((prev) => {
              if (!prev) return prev
              const hasExam = prev.examinations.some((e) => e.id === examination.id)
              const hasCase = prev.medicalCases.some((c) => c.id === medicalCase.id)
              const hasTreatment =
                treatment && prev.treatments.some((t) => t.id === treatment.id)
              return {
                ...prev,
                animals: prev.animals.map((a) => (a.id === animal.id ? animal : a)),
                medicalCases: hasCase
                  ? prev.medicalCases.map((c) => (c.id === medicalCase.id ? medicalCase : c))
                  : [medicalCase, ...prev.medicalCases],
                examinations: hasExam
                  ? prev.examinations.map((e) => (e.id === examination.id ? examination : e))
                  : [examination, ...prev.examinations],
                treatments: treatment
                  ? hasTreatment
                    ? prev.treatments.map((t) => (t.id === treatment.id ? treatment : t))
                    : [treatment, ...prev.treatments]
                  : prev.treatments,
                followUps: followUp
                  ? prev.followUps.map((f) => (f.id === followUp.id ? followUp : f))
                  : prev.followUps,
              }
            })
            return {
              ok: true,
              deduplicated: Boolean(response.deduplicated),
              examinationId: examination.id,
              medicalCaseId: medicalCase.id,
            }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local state completion if API is temporarily unreachable
        }
      }

      const targetAnimal = data.animals.find((a) => a.id === payload.animalId)
      if (!targetAnimal) {
        return { ok: false, error: 'Animal record not found.' }
      }

      const existingExam = payload.existingExaminationId
        ? data.examinations.find((e) => e.id === payload.existingExaminationId)
        : undefined
      const resolvedExamId = existingExam?.id ?? `EXM-${405 + data.examinations.length}`
      const targetCaseId = existingExam?.caseId || payload.caseId || null
      const existingCase =
        (targetCaseId ? data.medicalCases.find((c) => c.id === targetCaseId) : undefined) ||
        data.medicalCases.find((c) => c.sourceExaminationId === resolvedExamId)

      const findingStatus: FindingStatus =
        payload.assessment.overallAssessment === 'Healthy'
          ? 'Healthy / Stable'
          : payload.assessment.overallAssessment === 'Requires Treatment'
            ? 'Requires Treatment'
            : 'Observation Needed'

      const nextCaseStatus: MedicalCaseStatus =
        payload.assessment.overallAssessment === 'Healthy'
          ? 'Cleared'
          : payload.assessment.overallAssessment === 'Requires Treatment'
            ? 'Under Treatment'
            : payload.assessment.overallAssessment === 'Requires Further Examination'
              ? 'Open'
              : 'Monitoring'

      const priority: AttentionPriority =
        payload.assessment.overallAssessment === 'Requires Treatment'
          ? 'High'
          : payload.assessment.overallAssessment === 'Healthy'
            ? 'Normal'
            : 'Medium'

      const vitalsParts = [
        typeof payload.measurements.weightKg === 'number'
          ? `Weight ${payload.measurements.weightKg} kg`
          : null,
        payload.measurements.temperatureC?.trim()
          ? `Temp ${payload.measurements.temperatureC.trim()}°C`
          : null,
        payload.measurements.heartRateBpm?.trim()
          ? `HR ${payload.measurements.heartRateBpm.trim()} bpm`
          : null,
        payload.measurements.respiratoryRateBpm?.trim()
          ? `RR ${payload.measurements.respiratoryRateBpm.trim()} breaths/min`
          : null,
      ].filter(Boolean)

      const combinedNotes = [
        payload.assessment.diagnosis?.trim()
          ? `Diagnosis: ${payload.assessment.diagnosis.trim()}`
          : null,
        payload.assessment.findingsSummary.trim(),
        payload.assessment.additionalRemarks?.trim()
          ? `Remarks: ${payload.assessment.additionalRemarks.trim()}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')

      const resolvedCaseId = existingCase?.id ?? `CASE-${105 + data.medicalCases.length}`
      const savedCase: MedicalCase = existingCase
        ? {
            ...existingCase,
            status: nextCaseStatus,
            diagnosis: payload.assessment.diagnosis?.trim() || existingCase.diagnosis,
            notes: combinedNotes || existingCase.notes,
            clinicalOutcome:
              nextCaseStatus === 'Cleared'
                ? payload.assessment.findingsSummary.trim()
                : existingCase.clinicalOutcome,
            clearedByVet: nextCaseStatus === 'Cleared' ? data.currentVet.name : existingCase.clearedByVet,
            clearedAt: nextCaseStatus === 'Cleared' ? todayISO : existingCase.clearedAt,
          }
        : {
            id: resolvedCaseId,
            animalId: targetAnimal.id,
            reportedConcern:
              payload.assessment.diagnosis?.trim() ||
              payload.reason?.trim() ||
              `${payload.examType} clinical assessment`,
            priority,
            status: nextCaseStatus,
            openedAt: todayISO,
            attendingVet: data.currentVet.name,
            diagnosis: payload.assessment.diagnosis?.trim() || undefined,
            sourceExaminationId: resolvedExamId,
            notes: combinedNotes || undefined,
            clinicalOutcome:
              nextCaseStatus === 'Cleared' ? payload.assessment.findingsSummary.trim() : undefined,
            clearedByVet: nextCaseStatus === 'Cleared' ? data.currentVet.name : undefined,
            clearedAt: nextCaseStatus === 'Cleared' ? todayISO : undefined,
          }

      const savedExam: ExaminationRecord = existingExam
        ? {
            ...existingExam,
            caseId: savedCase.id,
            status: 'Completed',
            findingStatus,
            vitals: vitalsParts.join(' · ') || existingExam.vitals,
            clinicalNotes: combinedNotes || existingExam.clinicalNotes,
            measurements: payload.measurements,
            physicalFindings: payload.physicalFindings,
            assessment: payload.assessment,
            requestedBy: payload.requestedBy || existingExam.requestedBy || 'Admin',
            reason: payload.reason || existingExam.reason,
          }
        : {
            id: resolvedExamId,
            caseId: savedCase.id,
            animalId: targetAnimal.id,
            examType: payload.examType as ExamType,
            scheduledDate: payload.scheduledDate || todayISO,
            scheduledTime: payload.scheduledTime || '09:00 AM',
            status: 'Completed',
            requestedBy: payload.requestedBy || 'Admin',
            reason: payload.reason,
            findingStatus,
            vitals: vitalsParts.join(' · ') || undefined,
            clinicalNotes: combinedNotes || undefined,
            performedBy: data.currentVet.name,
            measurements: payload.measurements,
            physicalFindings: payload.physicalFindings,
            assessment: payload.assessment,
          }

      completedSubmissionIdsRef.current.set(payload.submissionId, {
        examinationId: savedExam.id,
        medicalCaseId: savedCase.id,
      })

      const plan = payload.assessment.treatmentPlan
      const fallbackTimestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      const fallbackTreatment: TreatmentRecord | null =
        payload.assessment.overallAssessment === 'Requires Treatment' &&
        plan &&
        plan.medicationName.trim()
          ? {
              id: `TRT-${304 + data.treatments.length}`,
              caseId: savedCase.id,
              animalId: targetAnimal.id,
              treatmentName: plan.treatmentName.trim() || 'Supportive Care',
              medicationName: plan.medicationName.trim(),
              dosage: plan.dosage.trim(),
              frequency: plan.frequency.trim(),
              route: plan.treatmentName.trim() || 'Clinical Protocol',
              startDate: plan.startDate || todayISO,
              endDate: plan.endDate || todayISO,
              durationDays: Math.max(1, Number(plan.durationDays) || 5),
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
              prescribedByVet: data.currentVet.name,
              prescribedAt: fallbackTimestamp,
              dispensingStatus: 'Pending Dispense',
              administrationLogs: [],
              updates: [],
              historyEvents: [
                {
                  id: `HIST-${Date.now()}`,
                  timestamp: fallbackTimestamp,
                  actor: data.currentVet.name,
                  action: 'Treatment Plan Prescribed',
                  details: `${plan.medicationName.trim()} (${plan.dosage.trim()}, ${plan.frequency.trim()})`,
                },
              ],
              planUpdates: [
                {
                  id: `PLAN-${Date.now()}`,
                  entryNumber: 1,
                  updatedAt: fallbackTimestamp,
                  updatedBy: data.currentVet.name,
                  isInitial: true,
                  previousPlan: null,
                  newPlan: {
                    treatmentName: plan.treatmentName.trim() || 'Supportive Care',
                    medicationName: plan.medicationName.trim(),
                    dosage: plan.dosage.trim(),
                    frequency: plan.frequency.trim(),
                    startDate: plan.startDate || todayISO,
                    endDate: plan.endDate || todayISO,
                    durationDays: Math.max(1, Number(plan.durationDays) || 5),
                    instructionsForKeeper: plan.instructionsForKeeper.trim(),
                  },
                  changesMade: 'Initial treatment plan.',
                },
              ],
            }
          : null

      setData((prev) => {
        if (!prev) return prev
        const hasCase = prev.medicalCases.some((c) => c.id === savedCase.id)
        const hasExam = prev.examinations.some((e) => e.id === savedExam.id)
        return {
          ...prev,
          medicalCases: hasCase
            ? prev.medicalCases.map((c) => (c.id === savedCase.id ? savedCase : c))
            : [savedCase, ...prev.medicalCases],
          examinations: hasExam
            ? prev.examinations.map((e) => (e.id === savedExam.id ? savedExam : e))
            : [savedExam, ...prev.examinations],
          treatments: fallbackTreatment
            ? [fallbackTreatment, ...prev.treatments]
            : prev.treatments,
          animals: prev.animals.map((a) => {
            if (a.id !== targetAnimal.id) return a
            const nextWeight = payload.measurements.weightKg
            const existingHistory = a.weightHistory ?? []
            const alreadyLogged = existingHistory.some((h) => h.examinationId === savedExam.id)
            const nextHistory =
              typeof nextWeight === 'number' && nextWeight > 0 && !alreadyLogged
                ? [
                    {
                      date: todayISO,
                      weightKg: nextWeight,
                      recordedBy: prev.currentVet.name,
                      note: `${payload.examType} (${savedExam.id})`,
                      examinationId: savedExam.id,
                    },
                    ...existingHistory,
                  ]
                : existingHistory
            const nextStatus: AnimalStatus =
              payload.assessment.overallAssessment === 'Requires Treatment'
                ? 'Under Treatment'
                : (payload.assessment.overallAssessment === 'Needs Monitoring' ||
                      payload.assessment.overallAssessment === 'Requires Further Examination') &&
                    a.status === 'Healthy'
                  ? 'Under Observation'
                  : a.status
            return {
              ...a,
              status: nextStatus,
              currentWeightKg:
                typeof nextWeight === 'number' && nextWeight > 0 ? nextWeight : a.currentWeightKg,
              weightRecordedAt:
                typeof nextWeight === 'number' && nextWeight > 0 ? todayISO : a.weightRecordedAt,
              weightHistory: nextHistory,
            }
          }),
          followUps: payload.followUpIdToComplete
            ? prev.followUps.map((f) =>
                f.id === payload.followUpIdToComplete
                  ? {
                      ...f,
                      status: 'Completed',
                      completedAt: `${todayISO} ${new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`,
                      completedBy: prev.currentVet.name,
                      notes: combinedNotes || f.notes,
                      examinationId: savedExam.id,
                    }
                  : f,
              )
            : prev.followUps,
        }
      })

      return {
        ok: true,
        deduplicated: false,
        examinationId: savedExam.id,
        medicalCaseId: savedCase.id,
      }
    },
    [data, todayISO],
  )

  const authorizePrescription = useCallback(
    (input: NewPrescriptionInput) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      if (data.currentVet.role !== 'Veterinarian') {
        return { ok: false, error: 'Only an authorized veterinarian can create prescriptions.' }
      }

      const targetCase = data.medicalCases.find((c) => c.id === input.caseId)
      if (!targetCase || targetCase.status === 'Cleared' || targetCase.status === 'Closed') {
        return { ok: false, error: 'Prescriptions must be linked to an active medical case.' }
      }

      const newTreatment: TreatmentRecord = {
        id: `TRT-${304 + data.treatments.length}`,
        caseId: input.caseId,
        animalId: input.animalId,
        medicationName: input.medicationName.trim(),
        dosage: input.dosage.trim(),
        frequency: input.frequency.trim(),
        route: input.route.trim(),
        durationDays: input.durationDays,
        currentDay: 1,
        status: 'Active',
        clinicalIndication: input.clinicalIndication.trim(),
        prescribedByVet: data.currentVet.name,
        prescribedAt: `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        dispensingStatus: 'Pending Dispense',
        administrationLogs: [],
      }

      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          treatments: [newTreatment, ...prev.treatments],
          medicalCases: prev.medicalCases.map((c) =>
            c.id === input.caseId ? { ...c, status: 'Under Treatment' } : c,
          ),
          animals: prev.animals.map((a) =>
            a.id === input.animalId ? { ...a, status: 'Under Treatment' } : a,
          ),
        }
      })

      return { ok: true }
    },
    [data, todayISO],
  )

  const dispenseMedication = useCallback(
    (treatmentId: string, dispensedBy = 'Vet Pharmacy') => {
      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          treatments: prev.treatments.map((t) =>
            t.id === treatmentId
              ? {
                  ...t,
                  dispensingStatus: 'Dispensed',
                  dispensedBy,
                  dispensedAt: timestamp,
                }
              : t,
          ),
        }
      })
    },
    [todayISO],
  )

  const recordAdministration = useCallback(
    (
      treatmentId: string,
      doseGiven: string,
      administeredBy?: string,
      notes?: string,
    ) => {
      if (!data) return { ok: false, error: 'Data not loaded.' }
      const target = data.treatments.find((t) => t.id === treatmentId)
      if (!target) return { ok: false, error: 'Treatment record not found.' }
      if (target.dispensingStatus !== 'Dispensed') {
        return {
          ok: false,
          error: 'Medication must be dispensed before administration can be logged.',
        }
      }

      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      const logId = `ADM-${904 + target.administrationLogs.length}`

      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          treatments: prev.treatments.map((t) =>
            t.id === treatmentId
              ? {
                  ...t,
                  administrationLogs: [
                    ...t.administrationLogs,
                    {
                      id: logId,
                      administeredAt: timestamp,
                      administeredBy: administeredBy || prev.currentVet.name,
                      doseGiven: doseGiven.trim(),
                      notes: notes?.trim() || undefined,
                    },
                  ],
                }
              : t,
          ),
        }
      })

      return { ok: true }
    },
    [data, todayISO],
  )

  const completeFollowUp = useCallback(
    (followUpId: string, notes?: string) => {
      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          followUps: prev.followUps.map((f) =>
            f.id === followUpId
              ? {
                  ...f,
                  status: 'Completed',
                  completedAt: timestamp,
                  completedBy: prev.currentVet.name,
                  notes: notes?.trim() || f.notes,
                }
              : f,
          ),
        }
      })
    },
    [todayISO],
  )

  const determineClinicalOutcome = useCallback(
    (
      caseId: string,
      outcome: string,
      newStatus: Extract<MedicalCaseStatus, 'Cleared' | 'Closed'>,
      nextAnimalStatus: AnimalStatus = 'Healthy',
    ) => {
      if (!data) return { ok: false, error: 'Data not loaded.' }
      if (data.currentVet.role !== 'Veterinarian') {
        return {
          ok: false,
          error: 'Only an authorized veterinarian can determine the final clinical outcome.',
        }
      }
      if (!outcome.trim()) {
        return { ok: false, error: 'Please document the final clinical outcome.' }
      }

      const targetCase = data.medicalCases.find((c) => c.id === caseId)
      if (!targetCase) return { ok: false, error: 'Medical case not found.' }

      setData((prev) => {
        if (!prev) return prev
        const remainingActiveCases = prev.medicalCases.filter(
          (c) =>
            c.animalId === targetCase.animalId &&
            c.id !== caseId &&
            c.status !== 'Cleared' &&
            c.status !== 'Closed',
        )

        return {
          ...prev,
          medicalCases: prev.medicalCases.map((c) =>
            c.id === caseId
              ? {
                  ...c,
                  status: newStatus,
                  clinicalOutcome: outcome.trim(),
                  clearedByVet: prev.currentVet.name,
                  clearedAt: todayISO,
                }
              : c,
          ),
          treatments: prev.treatments.map((t) =>
            t.caseId === caseId && t.status === 'Active'
              ? { ...t, status: 'Completed' }
              : t,
          ),
          animals:
            remainingActiveCases.length === 0
              ? prev.animals.map((a) =>
                  a.id === targetCase.animalId ? { ...a, status: nextAnimalStatus } : a,
                )
              : prev.animals,
        }
      })

      return { ok: true }
    },
    [data, todayISO],
  )

  const updateTreatmentPlan = useCallback(
    async (treatmentId: string, payload: UpdateTreatmentPlanPayload) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      if (data.dataSource === 'api') {
        try {
          const response = await patchTreatmentPlan(treatmentId, payload)
          if (response.ok && response.treatment) {
            const updated = response.treatment
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    treatments: prev.treatments.map((t) =>
                      t.id === updated.id ? updated : t,
                    ),
                  }
                : prev,
            )
            return { ok: true }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local state update if API is unreachable
        }
      }

      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      const safeDays = Math.max(1, Number(payload.durationDays) || 5)
      const startParts = (payload.startDate || todayISO).split('-')
      const endDateObj =
        startParts.length === 3
          ? new Date(Number(startParts[0]), Number(startParts[1]) - 1, Number(startParts[2]) + safeDays)
          : new Date()
      const endDate = `${endDateObj.getFullYear()}-${String(endDateObj.getMonth() + 1).padStart(2, '0')}-${String(endDateObj.getDate()).padStart(2, '0')}`

      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          treatments: prev.treatments.map((t) => {
            if (t.id !== treatmentId) return t
            const previousPlan = {
              treatmentName: t.treatmentName,
              medicationName: t.medicationName,
              dosage: t.dosage,
              frequency: t.frequency,
              startDate: t.startDate,
              endDate: t.endDate,
              durationDays: t.durationDays,
              instructionsForKeeper: t.instructionsForKeeper,
            }
            const nextPlan = {
              treatmentName: payload.treatmentName?.trim() || t.treatmentName,
              medicationName: payload.medicationName.trim(),
              dosage: payload.dosage.trim(),
              frequency: payload.frequency.trim(),
              startDate: payload.startDate || t.startDate || todayISO,
              endDate,
              durationDays: safeDays,
              instructionsForKeeper: payload.instructionsForKeeper.trim(),
            }
            const diffs: string[] = []
            if (previousPlan.medicationName !== nextPlan.medicationName) {
              diffs.push(`Changed medication from ${previousPlan.medicationName} to ${nextPlan.medicationName}`)
            }
            if (previousPlan.dosage !== nextPlan.dosage) {
              diffs.push(`Changed dosage from ${previousPlan.dosage} to ${nextPlan.dosage}`)
            }
            if (previousPlan.frequency !== nextPlan.frequency) {
              diffs.push(`Changed frequency from ${previousPlan.frequency} to ${nextPlan.frequency}`)
            }
            if (previousPlan.durationDays !== nextPlan.durationDays) {
              const verb = nextPlan.durationDays > previousPlan.durationDays ? 'Extended' : 'Adjusted'
              diffs.push(`${verb} duration from ${previousPlan.durationDays} days to ${nextPlan.durationDays} days`)
            } else if (previousPlan.startDate !== nextPlan.startDate || previousPlan.endDate !== nextPlan.endDate) {
              diffs.push(`Updated schedule dates (${nextPlan.startDate ?? '—'} to ${nextPlan.endDate ?? '—'})`)
            }
            if ((previousPlan.instructionsForKeeper ?? '').trim() !== (nextPlan.instructionsForKeeper ?? '').trim()) {
              diffs.push('Updated keeper instructions')
            }
            const changesMade =
              diffs.length > 0
                ? `${diffs.join('; ')}.`
                : 'Reviewed and confirmed treatment plan parameters.'
            const existingPlanUpdates =
              t.planUpdates && t.planUpdates.length > 0
                ? t.planUpdates
                : [
                    {
                      id: `PLAN-${t.id}-1`,
                      entryNumber: 1,
                      updatedAt: t.prescribedAt,
                      updatedBy: t.prescribedByVet,
                      isInitial: true,
                      previousPlan: null,
                      newPlan: previousPlan,
                      changesMade: 'Initial treatment plan.',
                    },
                  ]

            return {
              ...t,
              treatmentName: nextPlan.treatmentName,
              medicationName: nextPlan.medicationName,
              dosage: nextPlan.dosage,
              frequency: nextPlan.frequency,
              startDate: nextPlan.startDate,
              endDate,
              durationDays: safeDays,
              instructionsForKeeper: nextPlan.instructionsForKeeper,
              clinicalIndication:
                nextPlan.instructionsForKeeper || t.clinicalIndication,
              planUpdates: [
                ...existingPlanUpdates,
                {
                  id: `PLAN-${Date.now()}`,
                  entryNumber: existingPlanUpdates.length + 1,
                  updatedAt: timestamp,
                  updatedBy: prev.currentVet.name,
                  isInitial: false,
                  previousPlan,
                  newPlan: nextPlan,
                  changesMade,
                },
              ],
              historyEvents: [
                ...(t.historyEvents ?? []),
                {
                  id: `HIST-${Date.now()}`,
                  timestamp,
                  actor: prev.currentVet.name,
                  action: 'Treatment Plan Updated',
                  details: `${nextPlan.medicationName} (${nextPlan.dosage}, ${nextPlan.frequency}, ${safeDays} days) — ${changesMade}`,
                },
              ],
            }
          }),
        }
      })
      return { ok: true }
    },
    [data, todayISO],
  )

  const addTreatmentUpdate = useCallback(
    async (treatmentId: string, payload: AddTreatmentUpdatePayload) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      const trimmedMessage = payload.message.trim()
      const attachments = (payload.attachments ?? []).filter((att) => Boolean(att.url))
      if (!trimmedMessage && attachments.length === 0) {
        return { ok: false, error: 'Please write an update or attach an image.' }
      }

      if (data.dataSource === 'api') {
        try {
          const response = await postTreatmentUpdate(treatmentId, payload)
          if (response.ok && response.treatment) {
            const updated = response.treatment
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    treatments: prev.treatments.map((t) =>
                      t.id === updated.id ? updated : t,
                    ),
                  }
                : prev,
            )
            return { ok: true }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local state update
        }
      }

      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      const senderName =
        payload.senderName?.trim() ||
        (payload.senderRole === 'Keeper' ? 'Assigned Keeper' : data.currentVet.name)
      const newUpdate = {
        id: `UPD-${Date.now()}`,
        senderRole: payload.senderRole,
        senderName,
        createdAt: timestamp,
        message: trimmedMessage,
        attachments: attachments.length > 0 ? attachments : undefined,
      }

      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          treatments: prev.treatments.map((t) =>
            t.id === treatmentId
              ? {
                  ...t,
                  updates: [...(t.updates ?? []), newUpdate],
                  historyEvents: [
                    ...(t.historyEvents ?? []),
                    {
                      id: `HIST-${Date.now()}`,
                      timestamp,
                      actor: `${payload.senderRole} (${senderName})`,
                      action:
                        payload.senderRole === 'Keeper'
                          ? 'Keeper Observation Sent'
                          : 'Veterinarian Comment Added',
                      details: trimmedMessage || 'Photo attachment added',
                    },
                  ],
                }
              : t,
          ),
        }
      })
      return { ok: true }
    },
    [data, todayISO],
  )

  const completeTreatment = useCallback(
    async (treatmentId: string, completionNotes?: string) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      if (data.dataSource === 'api') {
        try {
          const response = await postCompleteTreatment(treatmentId, completionNotes)
          if (response.ok && response.treatment) {
            const updatedTreatment = response.treatment
            const updatedCase = response.medicalCase
            const updatedAnimal = response.animal
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    treatments: prev.treatments.map((t) =>
                      t.id === updatedTreatment.id ? updatedTreatment : t,
                    ),
                    medicalCases: updatedCase
                      ? prev.medicalCases.map((c) =>
                          c.id === updatedCase.id ? updatedCase : c,
                        )
                      : prev.medicalCases,
                    animals: updatedAnimal
                      ? prev.animals.map((a) =>
                          a.id === updatedAnimal.id ? updatedAnimal : a,
                        )
                      : prev.animals,
                  }
                : prev,
            )
            return { ok: true }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local state update
        }
      }

      const target = data.treatments.find((t) => t.id === treatmentId)
      if (!target) return { ok: false, error: 'Treatment record not found.' }
      const timestamp = `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      const notes =
        completionNotes?.trim() || 'Treatment completed by attending veterinarian.'

      setData((prev) => {
        if (!prev) return prev
        const remainingActiveForCase = prev.treatments.some(
          (t) => t.caseId === target.caseId && t.id !== target.id && t.status === 'Active',
        )
        const nextCases = prev.medicalCases.map((c) =>
          c.id === target.caseId && !remainingActiveForCase && c.status === 'Under Treatment'
            ? {
                ...c,
                status: 'Cleared' as const,
                clinicalOutcome: notes,
                clearedByVet: prev.currentVet.name,
                clearedAt: todayISO,
              }
            : c,
        )
        const remainingActiveForAnimal = prev.treatments.some(
          (t) => t.animalId === target.animalId && t.id !== target.id && t.status === 'Active',
        )
        const remainingOpenCases = nextCases.some(
          (c) =>
            c.animalId === target.animalId && c.status !== 'Cleared' && c.status !== 'Closed',
        )
        return {
          ...prev,
          treatments: prev.treatments.map((t) =>
            t.id === treatmentId
              ? {
                  ...t,
                  status: 'Completed',
                  completedAt: timestamp,
                  completedBy: prev.currentVet.name,
                  completionNotes: notes,
                  currentDay: t.durationDays,
                  historyEvents: [
                    ...(t.historyEvents ?? []),
                    {
                      id: `HIST-${Date.now()}`,
                      timestamp,
                      actor: prev.currentVet.name,
                      action: 'Treatment Completed',
                      details: notes,
                    },
                  ],
                }
              : t,
          ),
          medicalCases: nextCases,
          animals: prev.animals.map((a) =>
            a.id === target.animalId &&
            !remainingActiveForAnimal &&
            !remainingOpenCases &&
            a.status === 'Under Treatment'
              ? { ...a, status: 'Healthy' }
              : a,
          ),
        }
      })

      return { ok: true }
    },
    [data, todayISO],
  )

  const requestReschedule = useCallback(
    async (payload: CreateRescheduleRequestPayload) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      const requestedDate = payload.requestedDate.trim()
      const requestedTime = payload.requestedTime.trim()
      const reason = payload.reason.trim()
      if (!requestedDate || !requestedTime || !reason) {
        return {
          ok: false,
          error: 'Preferred date, preferred time, and reason for reschedule are required.',
        }
      }

      if (data.dataSource === 'api') {
        try {
          const response = await postRescheduleRequest({
            ...payload,
            requestedDate,
            requestedTime,
            reason,
          })
          if (response.ok && response.request) {
            const saved = response.request
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    rescheduleRequests: [saved, ...(prev.rescheduleRequests ?? [])],
                  }
                : prev,
            )
            return { ok: true, request: saved }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local pending request state if offline
        }
      }

      const targetExam =
        payload.targetType === 'checkup'
          ? data.examinations.find((e) => e.id === payload.targetId)
          : undefined
      const targetFollowUp =
        payload.targetType === 'follow-up'
          ? data.followUps.find((f) => f.id === payload.targetId)
          : undefined

      const animalId = targetExam?.animalId ?? targetFollowUp?.animalId ?? ''
      if (!animalId) {
        return { ok: false, error: 'Target schedule record not found.' }
      }

      const fallbackRequest: RescheduleRequestRecord = {
        id: `RSC-${101 + (data.rescheduleRequests?.length ?? 0)}`,
        targetType: payload.targetType,
        targetId: payload.targetId,
        animalId,
        currentDate: targetExam?.scheduledDate ?? targetFollowUp?.dueDate ?? todayISO,
        currentTime: targetExam?.scheduledTime ?? targetFollowUp?.dueTime ?? '09:00 AM',
        requestedDate,
        requestedTime,
        reason,
        requestedBy: data.currentVet.name,
        requestedAt: `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        status: 'Pending Admin Approval',
      }

      setData((prev) =>
        prev
          ? {
              ...prev,
              rescheduleRequests: [fallbackRequest, ...(prev.rescheduleRequests ?? [])],
            }
          : prev,
      )
      return { ok: true, request: fallbackRequest }
    },
    [data, todayISO],
  )

  const requestFollowUp = useCallback(
    async (payload: CreateFollowUpRequestPayload) => {
      if (!data) return { ok: false, error: 'Veterinary data not loaded.' }
      const reason = payload.reason.trim()
      const recommendedTimeframe = payload.recommendedTimeframe.trim()
      if (!payload.animalId || !payload.caseId || !reason || !recommendedTimeframe) {
        return {
          ok: false,
          error: 'Follow-up reason and recommended timeframe are required.',
        }
      }

      if (data.dataSource === 'api') {
        try {
          const response = await postFollowUpRequest({
            ...payload,
            reason,
            recommendedTimeframe,
            notes: payload.notes?.trim() || undefined,
          })
          if (response.ok && response.request) {
            const saved = response.request
            setData((prev) =>
              prev
                ? {
                    ...prev,
                    followUpRequests: [saved, ...(prev.followUpRequests ?? [])],
                  }
                : prev,
            )
            return { ok: true, request: saved }
          }
          if (response.error) {
            return { ok: false, error: response.error }
          }
        } catch {
          // Fall through cleanly to local pending request state
        }
      }

      const fallbackRequest: FollowUpRequestRecord = {
        id: `FUR-${101 + (data.followUpRequests?.length ?? 0)}`,
        animalId: payload.animalId,
        caseId: payload.caseId,
        examinationId: payload.examinationId ?? null,
        reason,
        recommendedTimeframe,
        notes: payload.notes?.trim() || undefined,
        requestedBy: data.currentVet.name,
        requestedAt: `${todayISO} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        status: 'Pending Admin Approval',
      }

      setData((prev) =>
        prev
          ? {
              ...prev,
              followUpRequests: [fallbackRequest, ...(prev.followUpRequests ?? [])],
            }
          : prev,
      )
      return { ok: true, request: fallbackRequest }
    },
    [data, todayISO],
  )

  return (
    <VetDataContext.Provider
      value={{
        data,
        loading,
        error,
        reload,
        todayISO,
        summaryCounts,
        pendingObservations,
        assignedCheckups,
        todaysFollowUps,
        attentionCases,
        activeTreatments,
        getAnimalById,
        markObservationReviewed,
        createExamination,
        updateExamination,
        rescheduleFollowUp,
        completeSteppedExamination,
        authorizePrescription,
        dispenseMedication,
        recordAdministration,
        completeFollowUp,
        determineClinicalOutcome,
        updateTreatmentPlan,
        addTreatmentUpdate,
        completeTreatment,
        requestReschedule,
        requestFollowUp,
      }}
    >
      {children}
    </VetDataContext.Provider>
  )
}

export function useVetData() {
  const ctx = useContext(VetDataContext)
  if (!ctx) {
    throw new Error('useVetData must be used within a VetDataProvider')
  }
  return ctx
}
