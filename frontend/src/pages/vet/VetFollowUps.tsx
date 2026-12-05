import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Dna,
  ExternalLink,
  FilePlus2,
  FileText,
  Heart,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  User,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import ListPaginationFooter from '../../components/vet/ListPaginationFooter'
import NewExaminationModal from '../../components/vet/NewExaminationModal'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import { useVetData } from '../../context/VetDataContext'
import type {
  AnimalRecord,
  ExamStatus,
  ExaminationRecord,
  FollowUpRecord,
  ObservationReport,
  RescheduleRequestRecord,
  StandardizedCheckupType,
} from '../../types/veterinary'
import {
  STANDARDIZED_CHECKUP_TYPES,
  resolveLinkedObservation,
  standardizeCheckupType,
} from '../../utils/clinicalTasks'

type UnifiedTaskStatus = ExamStatus | 'Missed'

const TASKS_PAGE_SIZE = 5

type UnifiedClinicalTask =
  | {
      key: string
      kind: 'checkup'
      examination: ExaminationRecord
      animal: AnimalRecord
      standardizedType: StandardizedCheckupType
      date: string
      time: string
      status: UnifiedTaskStatus
    }
  | {
      key: string
      kind: 'follow-up'
      followUp: FollowUpRecord
      animal: AnimalRecord
      standardizedType: StandardizedCheckupType
      date: string
      time: string
      status: UnifiedTaskStatus
    }

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return isoDate
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`
}

function AnimalThumbnail({
  src,
  alt,
  name,
  className,
}: {
  src?: string
  alt: string
  name: string
  className: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        className={`${className} bg-emerald-50/80 border border-emerald-200/70 flex items-center justify-center text-[#116B34] font-sora font-bold text-xs shrink-0`}
        aria-label={alt}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={`${className} object-cover shrink-0 bg-stone-100`}
    />
  )
}

function CheckupTypeBadge({
  checkupType,
}: {
  checkupType: StandardizedCheckupType
}) {
  if (checkupType === 'Follow-up Checkup') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/70 whitespace-nowrap">
        <RefreshCw className="w-3 h-3 shrink-0" />
        Follow-up Checkup
      </span>
    )
  }

  if (checkupType === 'Initial Checkup') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-emerald-50 text-[#116B34] border border-emerald-200/70 whitespace-nowrap">
        <Plus className="w-3 h-3 shrink-0" />
        Initial Checkup
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-emerald-50 text-[#116B34] border border-emerald-200/80 whitespace-nowrap">
      <Heart className="w-3 h-3 fill-current shrink-0" />
      Routine Checkup
    </span>
  )
}

function TaskStatusPill({ status }: { status: UnifiedTaskStatus }) {
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/70 whitespace-nowrap">
        <Activity className="w-3 h-3 shrink-0" />
        In Progress
      </span>
    )
  }

  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        Completed
      </span>
    )
  }

  if (status === 'Missed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
        Missed
      </span>
    )
  }

  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-500 border border-stone-200 whitespace-nowrap">
        Cancelled
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-600 border border-sky-200/70 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
      Scheduled
    </span>
  )
}

interface RequestRescheduleModalProps {
  isOpen: boolean
  title: string
  subtitle: string
  currentDate: string
  currentTime: string
  onClose: () => void
  onSubmit: (
    requestedDate: string,
    requestedTime: string,
    reason: string,
  ) => Promise<{ ok: boolean; error?: string }>
}

function RequestRescheduleModal({
  isOpen,
  title,
  subtitle,
  currentDate,
  currentTime,
  onClose,
  onSubmit,
}: RequestRescheduleModalProps) {
  if (!isOpen) return null
  return (
    <RequestRescheduleDialog
      key={`${title}-${currentDate}-${currentTime}`}
      title={title}
      subtitle={subtitle}
      currentDate={currentDate}
      currentTime={currentTime}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}

function RequestRescheduleDialog({
  title,
  subtitle,
  currentDate,
  currentTime,
  onClose,
  onSubmit,
}: Omit<RequestRescheduleModalProps, 'isOpen'>) {
  const [date, setDate] = useState(currentDate)
  const [time, setTime] = useState(currentTime)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!date.trim() || !time.trim() || !reason.trim()) {
      setError('Please enter your preferred date, preferred time, and reason for reschedule.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const result = await onSubmit(date.trim(), time.trim(), reason.trim())
      if (!result.ok) {
        setError(result.error || 'Unable to submit reschedule request.')
        return
      }
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="font-sora text-base font-bold text-stone-900">{title}</h2>
            <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label="Close reschedule dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/75 px-3.5 py-2.5 text-xs text-stone-700 leading-relaxed">
            <span className="font-semibold text-[#116B34] block">Admin Approval Required</span>
            Current confirmed schedule:{' '}
            <span className="font-semibold text-stone-900">
              {formatDisplayDate(currentDate)} • {currentTime}
            </span>
            . Submitting this request notifies the Admin to approve and confirm the final date and
            time.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reschedule-date"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Preferred Date
              </label>
              <input
                id="reschedule-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#116B34]"
              />
            </div>

            <div>
              <label
                htmlFor="reschedule-time"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Preferred Time
              </label>
              <input
                id="reschedule-time"
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 10:30 AM"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#116B34]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reschedule-reason"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
            >
              Reason for Reschedule
            </label>
            <textarea
              id="reschedule-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why a schedule change is requested..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#116B34]"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function MedicalHistorySectionCard({
  hasHistory,
  onViewHistory,
}: {
  hasHistory: boolean
  onViewHistory: () => void
}) {
  if (hasHistory) {
    return (
      <button
        type="button"
        onClick={onViewHistory}
        className="w-full text-left rounded-2xl bg-[#EFF7F0] hover:bg-[#E5F3E7] border border-emerald-200/75 hover:border-emerald-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors group cursor-pointer"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-[#116B34] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="font-sora text-sm font-bold text-stone-900">Medical History</h3>
            <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
              View past examinations, diagnoses, treatments, and clinical notes.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-white border border-emerald-300/80 text-xs font-semibold text-[#116B34] group-hover:bg-emerald-50 shrink-0 shadow-2xs whitespace-nowrap transition-colors">
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span>View History</span>
        </span>
      </button>
    )
  }

  return (
    <div className="rounded-2xl bg-[#F8FAF8] border border-stone-200/80 px-5 py-5 text-center space-y-2">
      <FilePlus2 className="w-8 h-8 text-stone-400 mx-auto" />
      <p className="font-sora text-sm font-bold text-stone-900">No Medical Record Yet</p>
      <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
        This animal does not have a medical record. A record will be created after the
        examination.
      </p>
    </div>
  )
}

export default function VetFollowUps() {
  const navigate = useNavigate()
  const {
    data,
    loading,
    error,
    reload,
    requestReschedule,
  } = useVetData()

  const [searchParams] = useSearchParams()
  const examIdParam = searchParams.get('examId')
  const followUpIdParam = searchParams.get('followUpId')
  const urlKey = `${examIdParam ?? ''}|${followUpIdParam ?? ''}`

  const initialUrlTaskKey = examIdParam
    ? `checkup:${examIdParam}`
    : followUpIdParam
      ? `follow-up:${followUpIdParam}`
      : null

  const [navState, setNavState] = useState<{
    urlKey: string
    selectedTaskKey?: string | null
    detailCleared?: boolean
    mobileDetailOpen?: boolean
  }>({ urlKey })

  const scopedNav = navState.urlKey === urlKey ? navState : null
  const selectedTaskKey: string | null =
    scopedNav && 'selectedTaskKey' in scopedNav
      ? (scopedNav.selectedTaskKey ?? null)
      : initialUrlTaskKey
  const detailCleared: boolean = scopedNav?.detailCleared ?? false
  const mobileDetailOpen: boolean =
    scopedNav?.mobileDetailOpen ?? Boolean(examIdParam || followUpIdParam)

  const setSelectedTaskKey = (value: string | null) =>
    setNavState((prev) => ({
      ...(prev.urlKey === urlKey ? prev : { urlKey }),
      urlKey,
      selectedTaskKey: value,
    }))
  const setDetailCleared = (value: boolean) =>
    setNavState((prev) => ({
      ...(prev.urlKey === urlKey ? prev : { urlKey }),
      urlKey,
      detailCleared: value,
    }))
  const setMobileDetailOpen = (value: boolean) =>
    setNavState((prev) => ({
      ...(prev.urlKey === urlKey ? prev : { urlKey }),
      urlKey,
      mobileDetailOpen: value,
    }))

  const [searchQuery, setSearchQuery] = useState('')
  const [checkupTypeFilter, setCheckupTypeFilter] = useState<string>('ALL')
  const [checkupStatusFilter, setCheckupStatusFilter] = useState<string>('ALL')
  const [pageState, setPageState] = useState<{ key: string; page: number } | null>(null)

  // Modal states
  const [examModalState, setExamModalState] = useState<{
    isOpen: boolean
    existingExamination?: ExaminationRecord | null
    initialAnimalId?: string | null
    initialCaseId?: string | null
    followUpIdToComplete?: string | null
    requestedBy?: string | null
    checkupReason?: string | null
    linkedObservation?: ObservationReport | null
  }>({ isOpen: false })

  const [rescheduleTarget, setRescheduleTarget] = useState<{
    kind: 'checkup' | 'follow-up'
    id: string
    title: string
    subtitle: string
    date: string
    time: string
  } | null>(null)

  const animalMap = useMemo(() => {
    return new Map((data?.animals ?? []).map((a) => [a.id, a]))
  }, [data])

  const caseMap = useMemo(() => {
    return new Map((data?.medicalCases ?? []).map((c) => [c.id, c]))
  }, [data])

  const pendingRescheduleMap = useMemo(() => {
    const map = new Map<string, RescheduleRequestRecord>()
    ;(data?.rescheduleRequests ?? []).forEach((req) => {
      if (req.status === 'Pending Admin Approval') {
        const key = `${req.targetType}:${req.targetId}`
        if (!map.has(key)) {
          map.set(key, req)
        }
      }
    })
    return map
  }, [data])

  // Unified Clinical Tasks list: combines Examinations + Follow-ups (displayed under 'Follow-up Checkup')
  const allUnifiedTasks = useMemo<UnifiedClinicalTask[]>(() => {
    if (!data) return []
    const statusOrder: Record<UnifiedTaskStatus, number> = {
      'In Progress': 0,
      Scheduled: 1,
      Missed: 2,
      Completed: 3,
      Cancelled: 4,
    }

    const completedExamIds = new Set(
      data.examinations.filter((ex) => ex.status === 'Completed').map((ex) => ex.id),
    )

    const examTasks: UnifiedClinicalTask[] = []
    data.examinations.forEach((ex) => {
      const animal = animalMap.get(ex.animalId)
      if (!animal || animal.archived) return
      examTasks.push({
        key: `checkup:${ex.id}`,
        kind: 'checkup',
        examination: ex,
        animal,
        standardizedType: standardizeCheckupType(ex, data.examinations),
        date: ex.scheduledDate,
        time: ex.scheduledTime,
        status: ex.status,
      })
    })

    const followUpTasks: UnifiedClinicalTask[] = []
    data.followUps.forEach((fu) => {
      const animal = animalMap.get(fu.animalId)
      if (!animal || animal.archived) return
      // Avoid duplicate entry when a completed follow-up is already represented by a completed examination
      if (fu.status === 'Completed' && fu.examinationId && completedExamIds.has(fu.examinationId)) {
        return
      }
      const mappedStatus: UnifiedTaskStatus =
        fu.status === 'Pending'
          ? 'Scheduled'
          : fu.status === 'Completed'
            ? 'Completed'
            : 'Missed'
      followUpTasks.push({
        key: `follow-up:${fu.id}`,
        kind: 'follow-up',
        followUp: fu,
        animal,
        standardizedType: 'Follow-up Checkup',
        date: fu.dueDate,
        time: fu.dueTime,
        status: mappedStatus,
      })
    })

    return [...examTasks, ...followUpTasks].sort((a, b) => {
      const stDiff = statusOrder[a.status] - statusOrder[b.status]
      if (stDiff !== 0) return stDiff
      const dateCmp = a.date.localeCompare(b.date)
      if (dateCmp !== 0) return dateCmp
      return a.time.localeCompare(b.time)
    })
  }, [data, animalMap])

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allUnifiedTasks.filter((task) => {
      if (checkupStatusFilter === 'ALL') {
        if (
          task.status !== 'Scheduled' &&
          task.status !== 'In Progress' &&
          task.status !== 'Missed'
        ) {
          return false
        }
      } else if (task.status !== checkupStatusFilter) {
        return false
      }

      if (checkupTypeFilter !== 'ALL' && task.standardizedType !== checkupTypeFilter) {
        return false
      }

      if (!q) return true

      const extraText =
        task.kind === 'checkup'
          ? `${task.examination.examType} ${task.examination.reason ?? ''} ${task.examination.caseId ?? ''}`
          : `${task.followUp.reason} ${task.followUp.caseId}`

      return (
        task.animal.id.toLowerCase().includes(q) ||
        task.animal.name.toLowerCase().includes(q) ||
        task.animal.species.toLowerCase().includes(q) ||
        task.standardizedType.toLowerCase().includes(q) ||
        extraText.toLowerCase().includes(q)
      )
    })
  }, [allUnifiedTasks, checkupStatusFilter, checkupTypeFilter, searchQuery])

  const filterKey = `${searchQuery}|${checkupTypeFilter}|${checkupStatusFilter}`
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / TASKS_PAGE_SIZE))
  const defaultPageForSelection = useMemo(() => {
    if (!selectedTaskKey) return 1
    const idx = filteredTasks.findIndex((t) => t.key === selectedTaskKey)
    return idx >= 0 ? Math.floor(idx / TASKS_PAGE_SIZE) + 1 : 1
  }, [filteredTasks, selectedTaskKey])

  const safePage = Math.min(
    pageState && pageState.key === filterKey ? pageState.page : defaultPageForSelection,
    totalPages,
  )

  const paginatedTasks = useMemo(() => {
    const start = (safePage - 1) * TASKS_PAGE_SIZE
    return filteredTasks.slice(start, start + TASKS_PAGE_SIZE)
  }, [filteredTasks, safePage])

  const activeTask = useMemo(() => {
    if (detailCleared) return null
    if (selectedTaskKey) {
      const foundInFiltered = filteredTasks.find((t) => t.key === selectedTaskKey)
      if (foundInFiltered) return foundInFiltered
      if (selectedTaskKey === initialUrlTaskKey) {
        const foundInAll = allUnifiedTasks.find((t) => t.key === selectedTaskKey)
        if (foundInAll) return foundInAll
      }
    }
    return paginatedTasks[0] ?? filteredTasks[0] ?? null
  }, [detailCleared, selectedTaskKey, initialUrlTaskKey, filteredTasks, paginatedTasks, allUnifiedTasks])

  // Derive details for the selected task (both checkups & follow-ups share unified Checkup Details view)
  const activeTaskContext = useMemo(() => {
    if (!activeTask || !data) return null
    const { animal, standardizedType } = activeTask
    const animalCompletedExams = data.examinations.filter(
      (e) => e.animalId === animal.id && e.status === 'Completed',
    )
    const hasMedicalHistory = animalCompletedExams.length > 0

    if (activeTask.kind === 'checkup') {
      const { examination } = activeTask
      const linkedObservation = resolveLinkedObservation(
        examination,
        data.observationReports,
        data.examinations,
      )
      const effectiveCaseId = examination.caseId ?? linkedObservation?.caseId ?? null
      const linkedCase = effectiveCaseId ? caseMap.get(effectiveCaseId) ?? null : null
      const requestedBy = examination.requestedBy || 'Admin'
      const reasonText =
        examination.reason ||
        linkedCase?.reportedConcern ||
        examination.clinicalNotes ||
        `${standardizedType} for ${animal.name}`
      const pendingReschedule = pendingRescheduleMap.get(`checkup:${examination.id}`) ?? null

      return {
        kind: 'checkup' as const,
        key: activeTask.key,
        id: examination.id,
        animal,
        standardizedType,
        status: activeTask.status,
        date: examination.scheduledDate,
        time: examination.scheduledTime,
        requestedBy,
        reasonText,
        linkedCase,
        linkedObservation,
        hasMedicalHistory,
        pendingReschedule,
        examination,
      }
    }

    const { followUp } = activeTask
    const linkedCase = caseMap.get(followUp.caseId) ?? null
    const linkedObservation = resolveLinkedObservation(
      {
        id: followUp.examinationId || followUp.id,
        caseId: followUp.caseId,
        animalId: animal.id,
        examType: 'Follow-up Checkup',
        scheduledDate: followUp.dueDate,
        scheduledTime: followUp.dueTime,
        status: 'Scheduled',
        performedBy: data.currentVet.name,
      },
      data.observationReports,
      data.examinations,
    )
    const pendingReschedule = pendingRescheduleMap.get(`follow-up:${followUp.id}`) ?? null

    return {
      kind: 'follow-up' as const,
      key: activeTask.key,
      id: followUp.id,
      animal,
      standardizedType,
      status: activeTask.status,
      date: followUp.dueDate,
      time: followUp.dueTime,
      requestedBy: 'Admin',
      reasonText: followUp.reason,
      linkedCase,
      linkedObservation,
      hasMedicalHistory,
      pendingReschedule,
      followUp,
    }
  }, [activeTask, data, caseMap, pendingRescheduleMap])

  const openAnimalMedicalRecords = (animalId: string) => {
    navigate(`/vet/records?animalId=${encodeURIComponent(animalId)}`)
  }

  const handleHeaderSelectAnimal = (animalId: string) => {
    const openMatch = allUnifiedTasks.find(
      (t) =>
        t.animal.id === animalId &&
        (t.status === 'Scheduled' || t.status === 'In Progress' || t.status === 'Missed'),
    )
    const anyMatch = openMatch ?? allUnifiedTasks.find((t) => t.animal.id === animalId)
    if (anyMatch) {
      const filteredIdx = filteredTasks.findIndex((t) => t.key === anyMatch.key)
      if (filteredIdx >= 0) {
        setPageState({
          key: filterKey,
          page: Math.floor(filteredIdx / TASKS_PAGE_SIZE) + 1,
        })
      }
      setSelectedTaskKey(anyMatch.key)
      setDetailCleared(false)
      setMobileDetailOpen(true)
    }
  }

  return (
    <VetLayout onSelectAnimal={handleHeaderSelectAnimal}>
      {/* Page Header Row (Matches Reference Layout: Title & Subtitle Left + Actions Right, No Header Search Bar) */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <CalendarCheck2 className="w-6 h-6 sm:w-7 sm:h-7 text-[#116B34] shrink-0" />
            <h1 className="font-sora text-2xl sm:text-[28px] font-extrabold tracking-tight text-stone-900 leading-tight">
              Clinical Tasks
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Manage scheduled checkups and follow-up examinations.
          </p>
        </div>

        <div className="hidden lg:flex items-center shrink-0">
          <VetHeaderActions onSelectAnimal={handleHeaderSelectAnimal} />
        </div>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/75 p-6 space-y-4 animate-pulse">
            <div className="h-10 w-64 bg-stone-100 rounded-xl" />
            <div className="h-11 bg-stone-100 rounded-xl" />
            <div className="space-y-3 pt-2">
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-5 bg-white rounded-2xl border border-stone-200/75 p-6 space-y-4 animate-pulse">
            <div className="h-7 w-44 bg-stone-200 rounded-lg" />
            <div className="h-24 bg-stone-100 rounded-2xl" />
            <div className="h-44 bg-stone-100 rounded-2xl" />
          </div>
        </div>
      ) : error && !data ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-8">
          <p className="font-sora text-base font-bold text-stone-900">
            Unable to load Clinical Tasks
          </p>
          <p className="text-sm text-stone-500 mt-1">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm font-semibold"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: Search/Filters and Unified Clinical Tasks Table */}
          <section className="lg:col-span-7 space-y-4">
            {/* Single Search Bar + Checkup Type & Status Filters */}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search animal (ID or name)..."
                  aria-label="Search animal by ID or name"
                  className="w-full min-h-[42px] pl-10 pr-8 py-2 rounded-xl border border-stone-200/90 bg-white text-sm text-stone-800 placeholder:text-stone-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#116B34]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-stone-400 hover:text-stone-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                <div className="relative">
                  <select
                    value={checkupTypeFilter}
                    onChange={(e) => setCheckupTypeFilter(e.target.value)}
                    aria-label="Filter by checkup type"
                    className="w-full min-h-[42px] pl-3.5 pr-8 py-2 rounded-xl border border-stone-200/90 bg-white text-xs sm:text-sm font-medium text-stone-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#116B34] appearance-none cursor-pointer"
                  >
                    <option value="ALL">Checkup Type: All</option>
                    {STANDARDIZED_CHECKUP_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronRight className="w-4 h-4 text-stone-400 rotate-90 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={checkupStatusFilter}
                    onChange={(e) => setCheckupStatusFilter(e.target.value)}
                    aria-label="Filter by checkup status"
                    className="w-full min-h-[42px] pl-3.5 pr-8 py-2 rounded-xl border border-stone-200/90 bg-white text-xs sm:text-sm font-medium text-stone-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#116B34] appearance-none cursor-pointer"
                  >
                    <option value="ALL">Status: All</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Missed">Missed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <ChevronRight className="w-4 h-4 text-stone-400 rotate-90 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Unified Clinical Tasks Table Card */}
            <div className="bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-3.5 sm:p-4">
              <div className="hidden md:grid lg:hidden xl:grid grid-cols-[minmax(0,1.35fr)_minmax(136px,auto)_minmax(112px,0.85fr)_minmax(106px,0.8fr)_18px] gap-2.5 items-center px-3.5 py-2.5 rounded-xl bg-[#EAF4ED]/80 text-xs font-semibold text-stone-700 mb-3">
                <span>Animal</span>
                <span>Checkup Type</span>
                <span>Date &amp; Time</span>
                <span>Status</span>
                <span className="sr-only">Open</span>
              </div>

              {filteredTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center">
                  <p className="text-sm font-semibold text-stone-700">
                    No matching clinical tasks found
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Try clearing the animal search or adjusting the Checkup Type or Status filters.
                  </p>
                </div>
              ) : (
                  <div className="space-y-2.5">
                  {paginatedTasks.map((task) => {
                    const isSelected = activeTask?.key === task.key
                    const hasPendingReschedule = pendingRescheduleMap.has(task.key)
                    return (
                      <button
                        key={task.key}
                        type="button"
                        onClick={() => {
                          setSelectedTaskKey(task.key)
                          setDetailCleared(false)
                          setMobileDetailOpen(true)
                        }}
                        className={`w-full text-left rounded-2xl border px-3.5 py-3 transition-all ${
                          isSelected
                            ? 'border-[#116B34] ring-1 ring-[#116B34]/20 bg-white shadow-[0_2px_8px_rgba(17,107,52,0.08)]'
                            : 'border-stone-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-emerald-300/80 hover:bg-emerald-50/20'
                        }`}
                      >
                        {/* Desktop Table Row */}
                        <div className="hidden md:grid lg:hidden xl:grid grid-cols-[minmax(0,1.35fr)_minmax(136px,auto)_minmax(112px,0.85fr)_minmax(106px,0.8fr)_18px] gap-2.5 items-center">
                          <div className="flex items-center gap-3 min-w-0">
                            <AnimalThumbnail
                              src={task.animal.image}
                              alt={task.animal.name}
                              name={task.animal.name}
                              className="w-14 h-11 rounded-xl border border-stone-200/80"
                            />
                            <div className="min-w-0">
                              <p className="font-sora text-sm font-bold text-stone-900 truncate">
                                {task.animal.id} {task.animal.name}
                              </p>
                              <p className="text-xs text-stone-500 truncate">{task.animal.species}</p>
                            </div>
                          </div>

                          <div>
                            <CheckupTypeBadge checkupType={task.standardizedType} />
                          </div>

                          <div className="flex items-start gap-1.5 text-xs text-stone-700 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                            <div className="leading-tight">
                              <span className="font-medium text-stone-800 block">
                                {formatDisplayDate(task.date)}
                              </span>
                              <span className="text-stone-500 block mt-0.5">{task.time}</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <TaskStatusPill status={task.status} />
                            {hasPendingReschedule && (
                              <span className="block text-[10px] font-semibold text-amber-700">
                                Reschedule Pending
                              </span>
                            )}
                          </div>

                          <ChevronRight className="w-4 h-4 text-stone-400 justify-self-end" />
                        </div>

                        {/* Mobile & Compact Split-Desktop Card */}
                        <div className="flex md:hidden lg:flex xl:hidden items-center gap-3">
                          <AnimalThumbnail
                            src={task.animal.image}
                            alt={task.animal.name}
                            name={task.animal.name}
                            className="w-16 h-14 rounded-xl border border-stone-200/80"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="font-sora text-sm font-bold text-stone-900 truncate leading-snug">
                              {task.animal.id} {task.animal.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">{task.animal.species}</p>
                            <div className="pt-0.5">
                              <CheckupTypeBadge checkupType={task.standardizedType} />
                            </div>
                            <p className="text-xs text-stone-700 flex items-center gap-1.5 pt-0.5">
                              <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                              <span className="truncate">
                                {formatDisplayDate(task.date)} • {task.time}
                              </span>
                            </p>
                            <div className="pt-0.5 flex items-center gap-2 flex-wrap">
                              <TaskStatusPill status={task.status} />
                              {hasPendingReschedule && (
                                <span className="text-[11px] font-semibold text-amber-700">
                                  Reschedule Pending
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}

              <ListPaginationFooter
                totalItems={filteredTasks.length}
                currentPage={safePage}
                pageSize={TASKS_PAGE_SIZE}
                itemLabel={filteredTasks.length === 1 ? 'task' : 'tasks'}
                ariaLabel="Clinical tasks pagination"
                onPageChange={(page) => setPageState({ key: filterKey, page })}
              />
            </div>
          </section>

          {/* RIGHT COLUMN (Desktop) / FULL-SCREEN PAGE (Mobile): Checkup Details */}
          <aside
            className={`${
              mobileDetailOpen
                ? 'fixed inset-0 z-[45] bg-[#F5F7F5] flex flex-col overflow-hidden lg:overflow-visible'
                : 'hidden'
            } lg:block lg:static lg:inset-auto lg:z-auto lg:col-span-5 lg:sticky lg:top-6 lg:bg-white lg:rounded-2xl lg:border lg:border-stone-200/75 lg:shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:p-5 xl:p-6`}
          >
            {/* Mobile Full-Screen Sticky Header */}
            <div className="lg:hidden sticky top-0 z-10 bg-white border-b border-stone-200/80 px-4 h-14 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-stone-800 hover:bg-stone-100 shrink-0"
                  aria-label="Back to Clinical Tasks"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="font-sora text-lg font-extrabold text-stone-900 truncate">
                  Checkup Details
                </h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto lg:overflow-visible p-4 pb-8 lg:p-0">
              {activeTaskContext ? (
                <div className="space-y-4">
                  {/* Desktop Panel Header */}
                  <div className="hidden lg:flex items-center justify-between pb-1">
                    <div className="flex items-center gap-2.5">
                      <CalendarCheck2 className="w-5 h-5 text-[#116B34]" />
                      <h2 className="font-sora text-lg font-extrabold text-stone-900">
                        Checkup Details
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailCleared(true)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                      aria-label="Close checkup details"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Animal Header Summary */}
                  <div className="bg-white lg:bg-transparent rounded-2xl lg:rounded-none border border-stone-200/75 lg:border-0 p-4 lg:p-0 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <AnimalThumbnail
                        src={activeTaskContext.animal.image}
                        alt={activeTaskContext.animal.name}
                        name={activeTaskContext.animal.name}
                        className="w-20 h-16 sm:w-[88px] sm:h-[70px] rounded-2xl border border-stone-200/80"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="font-sora text-base sm:text-lg font-extrabold text-stone-900 truncate">
                          {activeTaskContext.animal.id} {activeTaskContext.animal.name}
                        </p>
                        <p className="text-xs text-stone-600 flex items-center gap-1.5">
                          <Dna className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{activeTaskContext.animal.species}</span>
                        </p>
                        <p className="text-xs text-stone-600 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">
                            {activeTaskContext.animal.enclosureId
                              ? `Enclosure ${activeTaskContext.animal.enclosureId}`
                              : 'Unassigned Enclosure'}
                          </span>
                        </p>
                        <div className="lg:hidden pt-1">
                          <TaskStatusPill status={activeTaskContext.status} />
                        </div>
                      </div>
                    </div>

                    <div className="hidden lg:block shrink-0">
                      <TaskStatusPill status={activeTaskContext.status} />
                    </div>
                  </div>

                  {/* Checkup Information Card */}
                  <div className="rounded-2xl border border-stone-200/80 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
                    <div className="flex items-center gap-2 px-4 pt-3.5 pb-2.5 border-b border-stone-100">
                      <CalendarCheck2 className="w-4 h-4 text-[#116B34]" />
                      <h3 className="font-sora text-sm font-bold text-stone-900">
                        Checkup Information
                      </h3>
                    </div>

                    <div className="divide-y divide-stone-100 text-xs sm:text-sm">
                      <div className="grid grid-cols-[118px_1fr] xl:grid-cols-[126px_1fr] items-center">
                        <span className="font-semibold text-stone-700 px-4 py-2.5">
                          Checkup Type
                        </span>
                        <div className="min-w-0 px-3.5 py-2.5 flex items-center">
                          <CheckupTypeBadge checkupType={activeTaskContext.standardizedType} />
                        </div>
                      </div>

                      <div className="grid grid-cols-[118px_1fr] xl:grid-cols-[126px_1fr] items-center">
                        <span className="font-semibold text-stone-700 px-4 py-2.5">
                          Requested by
                        </span>
                        <span className="text-stone-800 px-3.5 py-2.5 inline-flex items-center gap-2 min-w-0">
                          <User className="w-4 h-4 text-stone-400 shrink-0" />
                          <span className="truncate">{activeTaskContext.requestedBy}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-[118px_1fr] xl:grid-cols-[126px_1fr] items-start">
                        <span className="font-semibold text-stone-700 px-4 py-2.5">
                          Schedule
                        </span>
                        <div className="px-3.5 py-2.5 min-w-0 space-y-1">
                          <span className="text-stone-800 inline-flex items-center gap-2 min-w-0 tabular-nums">
                            <Calendar className="w-4 h-4 text-stone-400 shrink-0" />
                            <span className="truncate">
                              {formatDisplayDate(activeTaskContext.date)} •{' '}
                              {activeTaskContext.time}
                            </span>
                          </span>
                          {activeTaskContext.pendingReschedule && (
                            <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1 inline-block">
                              Reschedule requested:{' '}
                              {formatDisplayDate(activeTaskContext.pendingReschedule.requestedDate)}{' '}
                              • {activeTaskContext.pendingReschedule.requestedTime} (Pending Admin
                              Approval)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-[118px_1fr] xl:grid-cols-[126px_1fr] items-start">
                        <span className="font-semibold text-stone-700 px-4 py-2.5">
                          Reason / Concern
                        </span>
                        <span className="text-stone-800 px-3.5 py-2.5 inline-flex items-start gap-2 leading-relaxed min-w-0">
                          <FileText className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                          <span>{activeTaskContext.reasonText}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Medical History Section (or Clean Empty State) */}
                  <MedicalHistorySectionCard
                    hasHistory={activeTaskContext.hasMedicalHistory}
                    onViewHistory={() => openAnimalMedicalRecords(activeTaskContext.animal.id)}
                  />

                  {/* Direct Action Buttons */}
                  {(activeTaskContext.status === 'Scheduled' ||
                    activeTaskContext.status === 'In Progress' ||
                    activeTaskContext.status === 'Missed') && (
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeTaskContext.kind === 'checkup') {
                            setExamModalState({
                              isOpen: true,
                              existingExamination: activeTaskContext.examination,
                              requestedBy: activeTaskContext.requestedBy,
                              checkupReason: activeTaskContext.reasonText,
                              linkedObservation: activeTaskContext.linkedObservation,
                            })
                          } else {
                            setExamModalState({
                              isOpen: true,
                              initialAnimalId: activeTaskContext.animal.id,
                              initialCaseId: activeTaskContext.followUp.caseId,
                              followUpIdToComplete: activeTaskContext.followUp.id,
                              requestedBy: activeTaskContext.requestedBy,
                              checkupReason: activeTaskContext.reasonText,
                              linkedObservation: activeTaskContext.linkedObservation,
                            })
                          }
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm font-semibold shadow-xs transition-colors"
                      >
                        <Stethoscope className="w-4 h-4 shrink-0" />
                        <span>
                          {activeTaskContext.kind === 'follow-up'
                            ? 'Start Follow-up Examination'
                            : 'Start Examination'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRescheduleTarget({
                            kind: activeTaskContext.kind,
                            id: activeTaskContext.id,
                            title: 'Request Reschedule',
                            subtitle: `${activeTaskContext.animal.id} ${activeTaskContext.animal.name} · ${activeTaskContext.standardizedType}`,
                            date: activeTaskContext.date,
                            time: activeTaskContext.time,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50/60 border border-[#116B34]/45 text-sm font-semibold text-[#116B34] transition-colors"
                      >
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>Reschedule</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-16 text-center space-y-2">
                  <CalendarCheck2 className="w-9 h-9 text-stone-300 mx-auto" />
                  <p className="font-sora text-sm font-bold text-stone-700">
                    Select a checkup to view details
                  </p>
                  <p className="text-xs text-stone-500">
                    Choose a task from the Clinical Tasks list to review details and start an
                    examination.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Stepped Examination Workflow Modal: Physical Examination -> Assessment -> Review & Save */}
      <NewExaminationModal
        isOpen={examModalState.isOpen}
        steppedWorkflow
        existingExamination={examModalState.existingExamination}
        initialAnimalId={examModalState.initialAnimalId}
        initialCaseId={examModalState.initialCaseId}
        followUpIdToComplete={examModalState.followUpIdToComplete}
        requestedBy={examModalState.requestedBy}
        checkupReason={examModalState.checkupReason}
        linkedObservation={examModalState.linkedObservation}
        onClose={() => setExamModalState({ isOpen: false })}
      />

      {/* Request Reschedule Modal (Admin approval required; does not overwrite confirmed schedule) */}
      <RequestRescheduleModal
        isOpen={Boolean(rescheduleTarget)}
        title={rescheduleTarget?.title || 'Request Reschedule'}
        subtitle={rescheduleTarget?.subtitle || ''}
        currentDate={rescheduleTarget?.date || ''}
        currentTime={rescheduleTarget?.time || ''}
        onClose={() => setRescheduleTarget(null)}
        onSubmit={async (requestedDate, requestedTime, reason) => {
          if (!rescheduleTarget) return { ok: false, error: 'No task selected.' }
          return requestReschedule({
            targetType: rescheduleTarget.kind,
            targetId: rescheduleTarget.id,
            requestedDate,
            requestedTime,
            reason,
          })
        }}
      />
    </VetLayout>
  )
}
