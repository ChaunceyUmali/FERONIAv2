import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getLocalDateISO } from '../data/vetFallbackData'
import { fetchVetDashboardData } from '../services/vetService'
import type {
  AnimalRecord,
  AnimalStatus,
  AttentionPriority,
  ExamStatus,
  ExamType,
  ExaminationRecord,
  FindingStatus,
  FollowUpRecord,
  MedicalCase,
  MedicalCaseStatus,
  ObservationReport,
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
    updates: Partial<Pick<ExaminationRecord, 'status' | 'findingStatus' | 'vitals' | 'clinicalNotes'>>,
  ) => void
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
      updates: Partial<Pick<ExaminationRecord, 'status' | 'findingStatus' | 'vitals' | 'clinicalNotes'>>,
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
    },
    [],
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
        authorizePrescription,
        dispenseMedication,
        recordAdministration,
        completeFollowUp,
        determineClinicalOutcome,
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
