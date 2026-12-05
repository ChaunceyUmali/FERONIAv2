import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  CalendarArrowDown,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Dna,
  Droplet,
  Image as ImageIcon,
  Info,
  MessageSquare,
  Paperclip,
  PawPrint,
  Pencil,
  Pill,
  Search,
  Send,
  Stethoscope,
  User,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import ListPaginationFooter from '../../components/vet/ListPaginationFooter'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import { useVetData } from '../../context/VetDataContext'
import type {
  AnimalRecord,
  AttentionPriority,
  TreatmentRecord,
  TreatmentUpdateAttachment,
} from '../../types/veterinary'
import { hasUnreviewedKeeperUpdates } from '../../utils/clinicalTasks'

type PrimaryTreatmentTab = 'ongoing' | 'completed'
type DetailSubTab = 'updates' | 'history'

const TREATMENTS_PAGE_SIZE = 5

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

const TREATMENT_NAME_OPTIONS = [
  'Supportive Care',
  'Respiratory Care',
  'Wound & Pain Care',
  'Skin Care',
  'Antimicrobial Therapy',
  'Fluid & Electrolyte Therapy',
  'Antiparasitic Protocol',
  'Nutritional Supplementation',
]

const FREQUENCY_OPTIONS = [
  'Once daily',
  'Twice daily (q12h)',
  'Every 8 hours (TID)',
  'Every 12 hours',
  'Every 48 hours',
  'Single dose',
  'As needed (PRN)',
]

function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return 'Not set'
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

function formatShortMonthDay(isoDate?: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) return isoDate
  return `${MONTHS_SHORT[monthIdx]} ${day}`
}

function addDaysISO(isoDate: string, days: number): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  date.setDate(date.getDate() + days)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDateTimeLabel(raw: string): string {
  const spaceIdx = raw.indexOf(' ')
  if (spaceIdx === -1) return formatDisplayDate(raw)
  const datePart = raw.slice(0, spaceIdx)
  const timePart = raw.slice(spaceIdx + 1)
  return `${formatDisplayDate(datePart)} • ${timePart}`
}

function formatTreatmentDuration(treatment: TreatmentRecord, fallbackToday: string): string {
  const startIso = treatment.startDate || treatment.prescribedAt.split(' ')[0] || fallbackToday
  const safeDays = Math.max(1, treatment.durationDays || 5)
  const endIso = treatment.endDate || addDaysISO(startIso, safeDays)
  return `${formatShortMonthDay(startIso)} – ${formatDisplayDate(endIso)} (${safeDays} ${
    safeDays === 1 ? 'day' : 'days'
  })`
}

function ObservationPriorityTag({ priority }: { priority: AttentionPriority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100/90 text-rose-700 whitespace-nowrap">
        High Priority
      </span>
    )
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/90 text-amber-800 whitespace-nowrap">
        Medium Priority
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DDF5E3] text-[#116B34] whitespace-nowrap">
      Low Priority
    </span>
  )
}

function AnimalPhoto({
  src,
  name,
  className,
}: {
  src?: string
  name: string
  className: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        className={`${className} bg-[#EFF7F0] border border-emerald-200/80 flex items-center justify-center text-[#116B34] font-sora font-bold text-sm shrink-0`}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={`${className} object-cover shrink-0 bg-stone-100`}
    />
  )
}

function AttachmentThumbnail({
  attachment,
  onOpen,
}: {
  attachment: TreatmentUpdateAttachment
  onOpen: (att: TreatmentUpdateAttachment) => void
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const failed = !attachment.url || failedSrc === attachment.url
  return (
    <button
      type="button"
      onClick={() => {
        if (!failed) onOpen(attachment)
      }}
      className="group relative rounded-xl overflow-hidden border border-stone-200/80 w-28 h-20 sm:w-32 sm:h-22 bg-stone-100 focus:outline-none focus:ring-2 focus:ring-[#116B34]"
    >
      {failed ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-[#EFF7F0] text-[#116B34] px-2">
          <ImageIcon className="w-4 h-4 shrink-0" />
          <span className="text-[10px] font-medium truncate max-w-full">
            {attachment.caption || 'Photo unavailable'}
          </span>
        </div>
      ) : (
        <img
          src={attachment.url}
          alt={attachment.caption || 'Treatment update photo'}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(attachment.url)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-150"
        />
      )}
    </button>
  )
}

function StatusPill({ status }: { status: TreatmentRecord['status'] }) {
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#116B34] border border-emerald-200/80 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Completed</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EFF7F0] text-[#116B34] border border-emerald-200/80 whitespace-nowrap shrink-0">
      <span className="w-2 h-2 rounded-full bg-[#116B34] shrink-0" />
      <span>Ongoing</span>
    </span>
  )
}

interface UpdatePlanModalProps {
  treatment: TreatmentRecord
  animal: AnimalRecord
  defaultStartDate: string
  onClose: () => void
  onSave: (payload: {
    treatmentName: string
    medicationName: string
    dosage: string
    frequency: string
    startDate: string
    durationDays: number
    instructionsForKeeper: string
  }) => Promise<{ ok: boolean; error?: string }>
}

function UpdateTreatmentPlanModal({
  treatment,
  animal,
  defaultStartDate,
  onClose,
  onSave,
}: UpdatePlanModalProps) {
  const [treatmentName, setTreatmentName] = useState(
    treatment.treatmentName || treatment.route || 'Supportive Care',
  )
  const [medicationName, setMedicationName] = useState(treatment.medicationName)
  const [dosage, setDosage] = useState(treatment.dosage)
  const [frequency, setFrequency] = useState(treatment.frequency)
  const [startDate, setStartDate] = useState(
    treatment.startDate || treatment.prescribedAt.split(' ')[0] || defaultStartDate,
  )
  const [durationDays, setDurationDays] = useState(Math.max(1, treatment.durationDays || 5))
  const [instructionsForKeeper, setInstructionsForKeeper] = useState(
    treatment.instructionsForKeeper || treatment.clinicalIndication || '',
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !medicationName.trim() ||
      !dosage.trim() ||
      !frequency.trim() ||
      !instructionsForKeeper.trim()
    ) {
      setError('Please complete medication, dosage, frequency, and keeper instructions.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await onSave({
        treatmentName: treatmentName.trim() || 'Supportive Care',
        medicationName: medicationName.trim(),
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        startDate,
        durationDays: Math.max(1, Number(durationDays) || 5),
        instructionsForKeeper: instructionsForKeeper.trim(),
      })
      if (!res.ok) {
        setError(res.error || 'Unable to update treatment plan.')
        return
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const endDate = addDaysISO(startDate, Math.max(1, durationDays))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Update Treatment Plan"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Update Treatment Plan
              </h2>
              <p className="text-xs text-stone-500">
                {animal.id} {animal.name} · {animal.species}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update treatment plan dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="edit-treatment-name"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Treatment Name
              </label>
              <input
                id="edit-treatment-name"
                list="vet-treatment-names"
                type="text"
                value={treatmentName}
                onChange={(e) => setTreatmentName(e.target.value)}
                placeholder="e.g., Supportive Care"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
              <datalist id="vet-treatment-names">
                {TREATMENT_NAME_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="edit-medication-name"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Medication <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-medication-name"
                type="text"
                value={medicationName}
                onChange={(e) => setMedicationName(e.target.value)}
                placeholder="e.g., Appetite Stimulant"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-dosage"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Dosage <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-dosage"
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g., 0.5 mL"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-frequency"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Frequency <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-frequency"
                list="vet-frequency-options"
                type="text"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                placeholder="e.g., Once daily"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
              <datalist id="vet-frequency-options">
                {FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="edit-start-date"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Start Date
              </label>
              <input
                id="edit-start-date"
                type="date"
                value={startDate}
                onChange={(e) => e.target.value && setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-duration-days"
                className="block text-xs font-bold text-stone-800 mb-1"
              >
                Duration (Days)
              </label>
              <input
                id="edit-duration-days"
                type="number"
                min={1}
                max={90}
                value={durationDays}
                onChange={(e) =>
                  setDurationDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 tabular-nums focus:outline-none focus:border-[#116B34]"
              />
              <p className="text-[11px] text-stone-500 mt-1 tabular-nums">
                Ends {formatDisplayDate(endDate)}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-keeper-instructions"
              className="block text-xs font-bold text-stone-800 mb-1"
            >
              Instruction for Keeper <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="edit-keeper-instructions"
              rows={3}
              value={instructionsForKeeper}
              onChange={(e) => setInstructionsForKeeper(e.target.value)}
              placeholder="Administer the medication once daily and monitor appetite and activity."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34] resize-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {saving ? 'Saving...' : 'Save Treatment Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CompleteTreatmentModal({
  animal,
  treatment,
  onClose,
  onConfirm,
}: {
  animal: AnimalRecord
  treatment: TreatmentRecord
  onClose: () => void
  onConfirm: (notes: string) => Promise<{ ok: boolean; error?: string }>
}) {
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const res = await onConfirm(notes)
      if (!res.ok) {
        setError(res.error || 'Unable to complete treatment.')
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
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Complete Treatment"
        className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Complete Treatment
              </h2>
              <p className="text-xs text-stone-500">
                {animal.id} {animal.name} · {treatment.medicationName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close complete treatment dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleConfirm(e)} className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Marking this treatment as completed will move it to the{' '}
            <span className="font-semibold text-stone-900">Completed</span> tab and record the
            final outcome in the animal&apos;s treatment history.
          </p>

          <div>
            <label
              htmlFor="complete-treatment-notes"
              className="block text-xs font-bold text-stone-800 mb-1"
            >
              Completion Notes <span className="text-stone-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="complete-treatment-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Appetite restored and clinical signs resolved. Cleared from active treatment."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-[#116B34] resize-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Completing...' : 'Confirm Completion'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const FOLLOW_UP_REASON_OPTIONS = [
  'Treatment Response Reassessment',
  'Post-Medication Recovery Check',
  'Symptom / Wound Evaluation',
  'Diagnostic / Lab Re-check',
  'Pre-Clearance Assessment',
  'Others',
] as const

const FOLLOW_UP_TIME_OPTIONS = [
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
] as const

function RequestFollowUpModal({
  minDate,
  onClose,
  onSubmit,
}: {
  minDate: string
  onClose: () => void
  onSubmit: (payload: {
    reason: string
    recommendedTimeframe: string
    notes?: string
  }) => Promise<{ ok: boolean; error?: string }>
}) {
  const [selectedReason, setSelectedReason] = useState('')
  const [customReason, setCustomReason] = useState('')
  const [scheduleDate, setScheduleDate] = useState('')
  const [dateFocused, setDateFocused] = useState(false)
  const [scheduleTime, setScheduleTime] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dateInputRef = useRef<HTMLInputElement | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const resolvedReason =
      selectedReason === 'Others' ? customReason.trim() : selectedReason.trim()

    if (!resolvedReason || !scheduleDate || !scheduleTime) {
      setError('Please select a follow-up reason, date, and time.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const res = await onSubmit({
        reason: resolvedReason,
        recommendedTimeframe: `${formatDisplayDate(scheduleDate)} · ${scheduleTime}`,
        notes: notes.trim() || undefined,
      })
      if (!res.ok) {
        setError(res.error || 'Unable to submit follow-up request.')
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
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Request Follow-up"
        className="relative z-10 w-full max-w-lg bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#DCF2E1] text-[#0D6E1E] flex items-center justify-center shrink-0">
              <CalendarArrowDown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sora text-lg sm:text-xl font-extrabold text-stone-900 leading-tight">
                Request Follow-up
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                Create a follow-up checkup for this animal.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close request follow-up dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="px-6 pb-6 space-y-4">
          {/* Reason for Follow-up */}
          <div>
            <label
              htmlFor="treatment-followup-reason"
              className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
            >
              Reason for Follow-up <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                id="treatment-followup-reason"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className={`w-full min-h-[44px] pl-3.5 pr-9 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#116B34] appearance-none cursor-pointer ${
                  selectedReason ? 'text-stone-900' : 'text-stone-500'
                }`}
              >
                <option value="">Select a reason</option>
                {FOLLOW_UP_REASON_OPTIONS.map((option) => (
                  <option key={option} value={option} className="text-stone-900">
                    {option === 'Others' ? 'Others (Specify)' : option}
                  </option>
                ))}
              </select>
              <ChevronRight className="w-4 h-4 text-stone-500 rotate-90 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {selectedReason === 'Others' && (
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Specify reason for follow-up..."
                aria-label="Custom reason for follow-up"
                className="mt-2.5 w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34]"
              />
            )}
          </div>

          {/* Recommended Schedule */}
          <div>
            <span className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5">
              Recommended Schedule <span className="text-rose-500">*</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => {
                  setDateFocused(true)
                  window.setTimeout(() => {
                    dateInputRef.current?.focus()
                    try {
                      dateInputRef.current?.showPicker?.()
                    } catch {
                      // Ignore browsers disallowing programmatic showPicker
                    }
                  }, 0)
                }}
                className="relative flex items-center cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-stone-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={dateInputRef}
                  id="treatment-followup-date"
                  type={scheduleDate || dateFocused ? 'date' : 'text'}
                  value={scheduleDate}
                  min={minDate}
                  onFocus={() => setDateFocused(true)}
                  onBlur={() => setDateFocused(false)}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  placeholder="Select date"
                  aria-label="Recommended follow-up date"
                  className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#116B34] ${
                    scheduleDate ? 'text-stone-900' : 'text-stone-500 placeholder:text-stone-500'
                  }`}
                />
              </div>

              <div className="relative">
                <Clock className="w-4 h-4 text-stone-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="treatment-followup-time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  aria-label="Recommended follow-up time"
                  className={`w-full min-h-[44px] pl-10 pr-9 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#116B34] appearance-none cursor-pointer ${
                    scheduleTime ? 'text-stone-900' : 'text-stone-500'
                  }`}
                >
                  <option value="">Select time</option>
                  {FOLLOW_UP_TIME_OPTIONS.map((slot) => (
                    <option key={slot} value={slot} className="text-stone-900">
                      {slot}
                    </option>
                  ))}
                </select>
                <ChevronRight className="w-4 h-4 text-stone-500 rotate-90 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Remarks / Instructions (Optional) */}
          <div>
            <label
              htmlFor="treatment-followup-notes"
              className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
            >
              Remarks / Instructions (Optional)
            </label>
            <textarea
              id="treatment-followup-notes"
              rows={4}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes or specific instructions for the follow-up checkup..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34] resize-y"
            />
            <p className="text-right text-xs text-stone-500 tabular-nums mt-1">
              {notes.length} / 300
            </p>
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#EFF7F0] border border-[#2A9D49] text-sm font-bold text-[#116B34] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0D6E1E] hover:bg-[#095717] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <CalendarArrowDown className="w-4 h-4 shrink-0" />
              <span>{submitting ? 'Submitting...' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function VetTreatments() {
  const {
    data,
    loading,
    error,
    reload,
    todayISO,
    updateTreatmentPlan,
    addTreatmentUpdate,
    completeTreatment,
    requestFollowUp,
  } = useVetData()

  const [searchParams, setSearchParams] = useSearchParams()
  const treatmentIdParam = searchParams.get('treatmentId')
  const filterParam = searchParams.get('filter')
  const needsReviewOnly = filterParam === 'needs-review'
  const urlKey = `${treatmentIdParam ?? ''}|${filterParam ?? ''}`

  const linkedTreatmentStatus = useMemo(() => {
    if (!treatmentIdParam || !data) return null
    return data.treatments.find((t) => t.id === treatmentIdParam)?.status ?? null
  }, [treatmentIdParam, data])

  const [navState, setNavState] = useState<{
    urlKey: string
    primaryTab?: PrimaryTreatmentTab
    selectedTreatmentId?: string | null
    detailCleared?: boolean
    mobileDetailOpen?: boolean
  }>({ urlKey })

  const scopedNav = navState.urlKey === urlKey ? navState : null
  const primaryTab: PrimaryTreatmentTab =
    scopedNav?.primaryTab ??
    (linkedTreatmentStatus === 'Completed' ? 'completed' : 'ongoing')
  const selectedTreatmentId: string | null =
    scopedNav && 'selectedTreatmentId' in scopedNav
      ? (scopedNav.selectedTreatmentId ?? null)
      : treatmentIdParam
  const detailCleared: boolean = scopedNav?.detailCleared ?? false
  const mobileDetailOpen: boolean =
    scopedNav?.mobileDetailOpen ?? Boolean(treatmentIdParam)

  const setPrimaryTab = (value: PrimaryTreatmentTab) =>
    setNavState((prev) => ({ ...(prev.urlKey === urlKey ? prev : { urlKey }), urlKey, primaryTab: value }))
  const setSelectedTreatmentId = (value: string | null) =>
    setNavState((prev) => ({ ...(prev.urlKey === urlKey ? prev : { urlKey }), urlKey, selectedTreatmentId: value }))
  const setDetailCleared = (value: boolean) =>
    setNavState((prev) => ({ ...(prev.urlKey === urlKey ? prev : { urlKey }), urlKey, detailCleared: value }))
  const setMobileDetailOpen = (value: boolean) =>
    setNavState((prev) => ({ ...(prev.urlKey === urlKey ? prev : { urlKey }), urlKey, mobileDetailOpen: value }))

  const [detailTab, setDetailTab] = useState<DetailSubTab>('updates')
  const [searchQuery, setSearchQuery] = useState('')
  const [pageState, setPageState] = useState<{ key: string; page: number } | null>(null)

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false)
  const [completeModalOpen, setCompleteModalOpen] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(
    null,
  )

  const [messageInput, setMessageInput] = useState('')
  const [stagedAttachments, setStagedAttachments] = useState<TreatmentUpdateAttachment[]>([])
  const [sendingMessage, setSendingMessage] = useState(false)
  const [composerErrorState, setComposerErrorState] = useState<{
    treatmentId: string
    message: string
  } | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const updatesEndRef = useRef<HTMLDivElement | null>(null)

  const animalMap = useMemo(
    () => new Map((data?.animals ?? []).map((a) => [a.id, a])),
    [data],
  )

  const { ongoingItems, completedItems } = useMemo(() => {
    if (!data) return { ongoingItems: [], completedItems: [] }
    const mapped = data.treatments
      .map((treatment) => ({
        treatment,
        animal: animalMap.get(treatment.animalId),
      }))
      .filter((item): item is { treatment: TreatmentRecord; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )

    return {
      ongoingItems: mapped.filter((i) => i.treatment.status === 'Active'),
      completedItems: mapped.filter((i) => i.treatment.status === 'Completed'),
    }
  }, [data, animalMap])

  const tabItems = primaryTab === 'ongoing' ? ongoingItems : completedItems

  const filteredItems = useMemo(() => {
    const base =
      needsReviewOnly && primaryTab === 'ongoing'
        ? tabItems.filter(({ treatment }) => hasUnreviewedKeeperUpdates(treatment))
        : tabItems

    const q = searchQuery.trim().toLowerCase()
    if (!q) return base
    return base.filter(({ treatment, animal }) => {
      const displayTreatment = treatment.treatmentName || treatment.medicationName
      return (
        animal.id.toLowerCase().includes(q) ||
        animal.name.toLowerCase().includes(q) ||
        animal.species.toLowerCase().includes(q) ||
        displayTreatment.toLowerCase().includes(q) ||
        treatment.medicationName.toLowerCase().includes(q)
      )
    })
  }, [tabItems, needsReviewOnly, primaryTab, searchQuery])

  const filterKey = `${primaryTab}|${needsReviewOnly ? '1' : '0'}|${searchQuery}`
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / TREATMENTS_PAGE_SIZE))
  const defaultPageForSelection = useMemo(() => {
    if (!selectedTreatmentId) return 1
    const idx = filteredItems.findIndex((i) => i.treatment.id === selectedTreatmentId)
    return idx >= 0 ? Math.floor(idx / TREATMENTS_PAGE_SIZE) + 1 : 1
  }, [filteredItems, selectedTreatmentId])

  const safePage = Math.min(
    pageState && pageState.key === filterKey ? pageState.page : defaultPageForSelection,
    totalPages,
  )

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * TREATMENTS_PAGE_SIZE
    return filteredItems.slice(start, start + TREATMENTS_PAGE_SIZE)
  }, [filteredItems, safePage])

  const activeItem = useMemo(() => {
    if (detailCleared) return null
    if (selectedTreatmentId) {
      const found = filteredItems.find((i) => i.treatment.id === selectedTreatmentId)
      if (found) return found
    }
    return paginatedItems[0] ?? filteredItems[0] ?? null
  }, [detailCleared, selectedTreatmentId, filteredItems, paginatedItems])

  const pendingFollowUpRequest = useMemo(() => {
    if (!activeItem || !data?.followUpRequests) return null
    return (
      data.followUpRequests.find(
        (req) =>
          req.caseId === activeItem.treatment.caseId &&
          req.status === 'Pending Admin Approval',
      ) ?? null
    )
  }, [activeItem, data])

  const activeCasePriority = useMemo<AttentionPriority>(() => {
    if (!activeItem || !data) return 'Normal'
    const linkedCase = data.medicalCases.find((c) => c.id === activeItem.treatment.caseId)
    return linkedCase?.priority ?? 'Normal'
  }, [activeItem, data])

  const composerError =
    composerErrorState && composerErrorState.treatmentId === activeItem?.treatment.id
      ? composerErrorState.message
      : null

  const handleHeaderSelectAnimal = (animalId: string) => {
    const ongoingIdx = ongoingItems.findIndex((i) => i.animal.id === animalId)
    if (ongoingIdx >= 0) {
      const match = ongoingItems[ongoingIdx]
      setPrimaryTab('ongoing')
      setSelectedTreatmentId(match.treatment.id)
      setPageState({
        key: `ongoing|${needsReviewOnly ? '1' : '0'}|${searchQuery}`,
        page: Math.floor(ongoingIdx / TREATMENTS_PAGE_SIZE) + 1,
      })
      setDetailCleared(false)
      setMobileDetailOpen(true)
      return
    }
    const completedIdx = completedItems.findIndex((i) => i.animal.id === animalId)
    if (completedIdx >= 0) {
      const match = completedItems[completedIdx]
      setPrimaryTab('completed')
      setSelectedTreatmentId(match.treatment.id)
      setPageState({
        key: `completed|${needsReviewOnly ? '1' : '0'}|${searchQuery}`,
        page: Math.floor(completedIdx / TREATMENTS_PAGE_SIZE) + 1,
      })
      setDetailCleared(false)
      setMobileDetailOpen(true)
    }
  }

  const handleFileSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const nextAttachments: TreatmentUpdateAttachment[] = []
    for (const file of Array.from(files).slice(0, 4)) {
      if (!file.type.startsWith('image/')) continue
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(file)
      })
      if (dataUrl) {
        nextAttachments.push({
          id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: dataUrl,
          caption: file.name,
        })
      }
    }
    if (nextAttachments.length > 0) {
      setStagedAttachments((prev) => [...prev, ...nextAttachments].slice(0, 4))
      setComposerErrorState(null)
    }
  }

  const handleSendMessage = async () => {
    if (!activeItem || sendingMessage) return
    const trimmed = messageInput.trim()
    if (!trimmed && stagedAttachments.length === 0) {
      setComposerErrorState({
        treatmentId: activeItem.treatment.id,
        message: 'Write a message or attach a photo before sending.',
      })
      return
    }
    setSendingMessage(true)
    setComposerErrorState(null)
    try {
      const senderName = data?.currentVet.name || 'Dr. Sarah Reyes'
      const res = await addTreatmentUpdate(activeItem.treatment.id, {
        senderRole: 'Veterinarian',
        senderName,
        message: trimmed,
        attachments: stagedAttachments,
      })
      if (!res.ok) {
        setComposerErrorState({
          treatmentId: activeItem.treatment.id,
          message: res.error || 'Unable to send update.',
        })
        return
      }
      setMessageInput('')
      setStagedAttachments([])
      setDetailTab('updates')
      window.setTimeout(() => {
        updatesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 60)
    } finally {
      setSendingMessage(false)
    }
  }

  const activeUpdates = activeItem?.treatment.updates ?? []
  const activeHistory = useMemo(() => {
    if (!activeItem) return []
    const t = activeItem.treatment
    if (t.historyEvents && t.historyEvents.length > 0) {
      return [...t.historyEvents].reverse()
    }
    const synthesized = [
      {
        id: `HIST-${t.id}-init`,
        timestamp: t.prescribedAt,
        actor: t.prescribedByVet,
        action: 'Treatment Plan Prescribed',
        details: `${t.medicationName} (${t.dosage}, ${t.frequency})`,
      },
      ...(t.dispensedAt
        ? [
            {
              id: `HIST-${t.id}-disp`,
              timestamp: t.dispensedAt,
              actor: t.dispensedBy || 'Vet Pharmacy',
              action: 'Medication Dispensed',
              details: t.medicationName,
            },
          ]
        : []),
      ...t.administrationLogs.map((log) => ({
        id: log.id,
        timestamp: log.administeredAt,
        actor: log.administeredBy,
        action: 'Dose Administered',
        details: [log.doseGiven, log.notes].filter(Boolean).join(' · '),
      })),
    ]
    return synthesized.reverse()
  }, [activeItem])

  return (
    <VetLayout onSelectAnimal={handleHeaderSelectAnimal}>
      {/* Desktop Top Utility Bar */}
      <div className="hidden lg:flex items-center justify-end gap-2.5 mb-4">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search animal (ID or name)..."
            aria-label="Search animal by ID or name"
            className="w-64 pl-9 pr-8 py-2.5 rounded-full bg-white border border-stone-200/90 text-sm text-stone-900 placeholder-stone-400 shadow-2xs focus:outline-none focus:border-[#116B34] transition-colors"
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

        <VetHeaderActions onSelectAnimal={handleHeaderSelectAnimal} />
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/75 p-6 space-y-4 animate-pulse">
            <div className="h-8 w-44 bg-stone-200 rounded-lg" />
            <div className="h-10 w-64 bg-stone-100 rounded-full" />
            <div className="space-y-3 pt-2">
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-7 bg-white rounded-2xl border border-stone-200/75 p-6 space-y-4 animate-pulse">
            <div className="h-7 w-48 bg-stone-200 rounded-lg" />
            <div className="h-24 bg-stone-100 rounded-2xl" />
            <div className="h-52 bg-stone-100 rounded-2xl" />
          </div>
        </div>
      ) : error && !data ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-8">
          <p className="font-sora text-base font-bold text-stone-900">
            Unable to load Treatments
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
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] gap-5 items-start">
          {/* LEFT PANEL: TREATMENTS LIST */}
          <section
            className={`bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 sm:p-6 ${
              mobileDetailOpen && activeItem ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Header */}
            <div className="relative flex items-start justify-between gap-3 mb-4 sm:mb-5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-[#EFF7F0] border border-emerald-200/60 text-[#116B34] flex items-center justify-center shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-sora text-xl sm:text-[26px] font-extrabold tracking-tight text-stone-900 leading-tight">
                    Treatments
                  </h1>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    Monitor and manage the treatment of animals.
                  </p>
                </div>
              </div>
              <PawPrint
                aria-hidden="true"
                className="hidden sm:block w-10 h-10 text-[#116B34]/15 rotate-12 shrink-0 pointer-events-none select-none"
              />
            </div>

            {/* Two Tabs ONLY: Ongoing and Completed */}
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => {
                  setPrimaryTab('ongoing')
                  setDetailCleared(false)
                  setSelectedTreatmentId(null)
                  setMobileDetailOpen(false)
                }}
                className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap tabular-nums transition-all ${
                  primaryTab === 'ongoing'
                    ? 'bg-[#116B34] text-white shadow-xs'
                    : 'bg-white text-stone-800 border border-stone-200/90 hover:border-emerald-300 hover:text-[#116B34]'
                }`}
              >
                <Pill
                  className={`w-4 h-4 shrink-0 ${
                    primaryTab === 'ongoing' ? 'text-white' : 'text-[#116B34]'
                  }`}
                />
                <span>Ongoing ({ongoingItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPrimaryTab('completed')
                  setDetailCleared(false)
                  setSelectedTreatmentId(null)
                  setMobileDetailOpen(false)
                }}
                className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap tabular-nums transition-all ${
                  primaryTab === 'completed'
                    ? 'bg-[#116B34] text-white shadow-xs'
                    : 'bg-white text-stone-800 border border-stone-200/90 hover:border-emerald-300 hover:text-[#116B34]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    primaryTab === 'completed' ? 'text-white' : 'text-stone-600'
                  }`}
                />
                <span>Completed ({completedItems.length})</span>
              </button>
            </div>

            {/* Optional needs-review filter chip when redirected from Dashboard */}
            {needsReviewOnly && primaryTab === 'ongoing' && (
              <div className="mb-3 flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-50/70 border border-rose-200/70 text-xs">
                <span className="font-medium text-rose-800">
                  Showing treatments with Keeper updates needing review ({filteredItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams)
                    next.delete('filter')
                    setSearchParams(next, { replace: true })
                  }}
                  className="font-semibold text-[#116B34] hover:underline whitespace-nowrap"
                >
                  Show all
                </button>
              </div>
            )}

            {/* Search bar inside list panel */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search animal (ID or name)..."
                aria-label="Filter treatments by animal ID, name, species, or treatment"
                className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-full border border-stone-200/90 bg-white text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear treatment search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Animal Treatment Rows */}
            <div className="space-y-2.5">
              {filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAFBF9] px-5 py-10 text-center space-y-2">
                  <Pill className="w-7 h-7 text-stone-300 mx-auto" />
                  <p className="font-sora text-sm font-bold text-stone-800">
                    {searchQuery.trim()
                      ? 'No matching treatments found'
                      : primaryTab === 'ongoing'
                        ? 'No ongoing treatments'
                        : 'No completed treatments yet'}
                  </p>
                  <p className="text-xs text-stone-500 max-w-xs mx-auto">
                    {searchQuery.trim()
                      ? 'Try searching by a different animal ID, name, species, or treatment.'
                      : primaryTab === 'ongoing'
                        ? 'Prescribed treatments from clinical examinations will appear here automatically.'
                        : 'Treatments marked complete by the veterinarian will appear here.'}
                  </p>
                </div>
              ) : (
                paginatedItems.map(({ treatment, animal }) => {
                  const isSelected = activeItem?.treatment.id === treatment.id
                  const displayTreatmentName =
                    treatment.treatmentName || treatment.medicationName
                  return (
                    <button
                      key={treatment.id}
                      type="button"
                      onClick={() => {
                        setSelectedTreatmentId(treatment.id)
                        setDetailCleared(false)
                        setMobileDetailOpen(true)
                      }}
                      className={`w-full text-left rounded-2xl border p-3 sm:p-3.5 transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#73BE84] bg-[#F7FBF7] ring-1 ring-[#73BE84]/40 shadow-2xs'
                          : 'border-stone-200/80 bg-white hover:border-emerald-300/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <AnimalPhoto
                          src={animal.image}
                          name={animal.name}
                          className="w-14 h-12 rounded-xl border border-stone-200/70"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-sora text-sm font-bold text-stone-900 truncate">
                            {animal.id} {animal.name}
                          </p>
                          <p className="text-xs text-stone-600 truncate mt-0.5">
                            {animal.species}
                          </p>
                          <p className="sm:hidden text-xs font-medium text-stone-800 truncate mt-1">
                            {displayTreatmentName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="hidden sm:inline-block text-xs font-medium text-stone-800 max-w-[140px] truncate">
                          {displayTreatmentName}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                            treatment.status === 'Completed'
                              ? 'bg-emerald-50 text-[#116B34] border border-emerald-200/70'
                              : 'bg-[#EFF7F0] text-[#116B34]'
                          }`}
                        >
                          {treatment.status === 'Completed' ? 'Completed' : 'Ongoing'}
                        </span>
                        <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            <ListPaginationFooter
              totalItems={filteredItems.length}
              currentPage={safePage}
              pageSize={TREATMENTS_PAGE_SIZE}
              itemLabel={filteredItems.length === 1 ? 'treatment' : 'treatments'}
              ariaLabel="Treatments pagination"
              onPageChange={(page) => setPageState({ key: filterKey, page })}
            />
          </section>

          {/* RIGHT PANEL: TREATMENT DETAILS */}
          <section
            className={`bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 sm:p-6 ${
              mobileDetailOpen && activeItem ? 'block' : 'hidden lg:block'
            }`}
          >
            {!activeItem ? (
              <div className="py-16 px-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center mx-auto">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Select a Treatment Record
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto">
                  Choose an animal from the list to review its treatment plan, keeper updates,
                  and clinical progress.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Details Header */}
                <div className="flex items-center justify-between gap-2 pb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileDetailOpen(false)}
                      aria-label="Back to treatments list"
                      className="lg:hidden p-1.5 -ml-1 rounded-lg text-stone-600 hover:bg-stone-100"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <ClipboardList className="w-5 h-5 text-[#116B34] shrink-0" />
                    <h2 className="font-sora text-lg sm:text-[20px] font-extrabold text-stone-900 truncate">
                      Treatment Details
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileDetailOpen(false)
                      setDetailCleared(true)
                    }}
                    aria-label="Close treatment details"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Animal Summary Row */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pb-1">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AnimalPhoto
                      src={activeItem.animal.image}
                      name={activeItem.animal.name}
                      className="w-[82px] h-[64px] rounded-xl border border-stone-200/80"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-sora text-base sm:text-[18px] font-extrabold text-stone-900 truncate">
                        {activeItem.animal.id} {activeItem.animal.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Dna className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span>{activeItem.animal.species}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span>{activeItem.animal.age || 'Adult'}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <StatusPill status={activeItem.treatment.status} />
                </div>

                {/* Treatment Plan Card */}
                <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                        Treatment Plan
                      </h3>
                    </div>

                    {activeItem.treatment.status === 'Active' && (
                      <button
                        type="button"
                        onClick={() => setEditModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFF7F0] hover:bg-emerald-100/80 border border-emerald-200/80 text-xs font-semibold text-[#116B34] transition-colors whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        <span>Update Treatment Plan</span>
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-stone-100 text-xs sm:text-[13px]">
                    <div className="grid grid-cols-[125px_1fr] sm:grid-cols-[150px_1fr] py-2 items-center">
                      <span className="inline-flex items-center gap-2 font-bold text-stone-800 pr-2 border-r border-stone-100">
                        <Pill className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                        <span>Medication</span>
                      </span>
                      <span className="text-stone-900 font-medium pl-3">
                        {activeItem.treatment.medicationName}
                      </span>
                    </div>

                    <div className="grid grid-cols-[125px_1fr] sm:grid-cols-[150px_1fr] py-2 items-center">
                      <span className="inline-flex items-center gap-2 font-bold text-stone-800 pr-2 border-r border-stone-100">
                        <Droplet className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                        <span>Dosage</span>
                      </span>
                      <span className="text-stone-800 pl-3 tabular-nums">
                        {activeItem.treatment.dosage}
                      </span>
                    </div>

                    <div className="grid grid-cols-[125px_1fr] sm:grid-cols-[150px_1fr] py-2 items-center">
                      <span className="inline-flex items-center gap-2 font-bold text-stone-800 pr-2 border-r border-stone-100">
                        <Calendar className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                        <span>Frequency</span>
                      </span>
                      <span className="text-stone-800 pl-3">
                        {activeItem.treatment.frequency}
                      </span>
                    </div>

                    <div className="grid grid-cols-[125px_1fr] sm:grid-cols-[150px_1fr] py-2 items-center">
                      <span className="inline-flex items-center gap-2 font-bold text-stone-800 pr-2 border-r border-stone-100">
                        <Calendar className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                        <span>Duration</span>
                      </span>
                      <span className="text-stone-800 pl-3 tabular-nums">
                        {formatTreatmentDuration(activeItem.treatment, todayISO)}
                      </span>
                    </div>
                  </div>

                  {/* Instruction for Keeper */}
                  <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/60 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#116B34] shrink-0 sm:w-[140px]">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      <span>Instruction for Keeper</span>
                    </span>
                    <span className="text-stone-800 leading-relaxed">
                      {activeItem.treatment.instructionsForKeeper ||
                        activeItem.treatment.clinicalIndication}
                    </span>
                  </div>
                </div>

                {/* Sub-tabs: Treatment Updates & Treatment History */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-stone-200/80 bg-white">
                    <button
                      type="button"
                      onClick={() => setDetailTab('updates')}
                      className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap tabular-nums transition-colors ${
                        detailTab === 'updates'
                          ? 'bg-[#116B34] text-white'
                          : 'bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Treatment Updates ({activeUpdates.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailTab('history')}
                      className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap border-l border-stone-200/80 transition-colors ${
                        detailTab === 'history'
                          ? 'bg-[#116B34] text-white'
                          : 'bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Treatment History</span>
                    </button>
                  </div>

                  {detailTab === 'updates' ? (
                    <div className="rounded-2xl border border-stone-200/80 bg-[#FAFBF9] p-3.5 sm:p-4 space-y-3.5">
                      {/* Chronological Conversation */}
                      <div className="max-h-[320px] overflow-y-auto pr-1 space-y-3">
                        {activeUpdates.length === 0 ? (
                          <div className="py-8 text-center text-xs text-stone-500">
                            No treatment updates yet. Keepers can send observations with photos
                            and the veterinarian can reply below.
                          </div>
                        ) : (
                          activeUpdates.map((msg, idx) => {
                            const isKeeper = msg.senderRole === 'Keeper'
                            const isLast = idx === activeUpdates.length - 1
                            const keeperPriority: AttentionPriority =
                              msg.priority ?? activeCasePriority
                            return (
                              <div key={msg.id} className="relative pl-8">
                                {!isLast && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute left-[13px] top-7 bottom-[-14px] w-[1.5px] bg-stone-200"
                                  />
                                )}
                                <span
                                  aria-hidden="true"
                                  className={`absolute left-0 top-1.5 w-7 h-7 rounded-full flex items-center justify-center border ${
                                    isKeeper
                                      ? 'bg-[#EFF7F0] border-emerald-200 text-[#116B34]'
                                      : 'bg-white border-stone-300 text-[#116B34]'
                                  }`}
                                >
                                  {isKeeper ? (
                                    <User className="w-3.5 h-3.5" />
                                  ) : (
                                    <Stethoscope className="w-3.5 h-3.5" />
                                  )}
                                </span>

                                <div className="rounded-xl border border-stone-200/80 bg-white p-3 space-y-2 shadow-2xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {isKeeper ? (
                                        <User className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                                      ) : (
                                        <Stethoscope className="w-3.5 h-3.5 text-[#116B34] shrink-0" />
                                      )}
                                      <span className="font-bold text-stone-900">
                                        {msg.senderRole}
                                      </span>
                                      <span className="text-stone-400">·</span>
                                      <span className="text-stone-500 truncate">
                                        {msg.senderName}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 flex-wrap justify-end shrink-0">
                                      {isKeeper && (
                                        <ObservationPriorityTag priority={keeperPriority} />
                                      )}
                                      <span className="text-[11px] text-stone-500 tabular-nums whitespace-nowrap">
                                        {formatDateTimeLabel(msg.createdAt)}
                                      </span>
                                    </div>
                                  </div>

                                  {msg.message && (
                                    <p className="text-xs sm:text-[13px] text-stone-800 leading-relaxed whitespace-pre-wrap">
                                      {msg.message}
                                    </p>
                                  )}

                                  {msg.attachments && msg.attachments.length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-0.5">
                                      {msg.attachments.map((att) => (
                                        <AttachmentThumbnail
                                          key={att.id}
                                          attachment={att}
                                          onOpen={(item) =>
                                            setLightboxImage({
                                              url: item.url,
                                              caption: item.caption,
                                            })
                                          }
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          })
                        )}
                        <div ref={updatesEndRef} />
                      </div>

                      {/* Message Composer */}
                      <div className="pt-2 border-t border-stone-200/70 space-y-2.5">

                        {stagedAttachments.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {stagedAttachments.map((att) => (
                              <div
                                key={att.id}
                                className="relative w-16 h-14 rounded-lg overflow-hidden border border-stone-200 bg-white"
                              >
                                <img
                                  src={att.url}
                                  alt={att.caption || 'Staged photo'}
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStagedAttachments((prev) =>
                                      prev.filter((item) => item.id !== att.id),
                                    )
                                  }
                                  aria-label="Remove attached photo"
                                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-stone-900/75 text-white flex items-center justify-center"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              void handleFileSelected(e.target.files)
                              e.target.value = ''
                            }}
                          />
                          <input
                            type="text"
                            value={messageInput}
                            onChange={(e) => {
                              setMessageInput(e.target.value)
                              if (composerError) setComposerErrorState(null)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault()
                                void handleSendMessage()
                              }
                            }}
                            placeholder="Write a treatment update or comment..."
                            aria-label="Write a treatment update or comment"
                            className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34]"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            aria-label="Attach file"
                            title="Attach photo"
                            className="w-10 h-10 rounded-xl border border-stone-200 bg-white text-stone-600 hover:text-[#116B34] hover:border-emerald-300 flex items-center justify-center shrink-0 transition-colors"
                          >
                            <Paperclip className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={sendingMessage}
                            onClick={() => void handleSendMessage()}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                          >
                            <Send className="w-4 h-4" />
                            <span>Send</span>
                          </button>
                        </div>

                        {composerError && (
                          <p className="text-xs text-rose-600">{composerError}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* TREATMENT HISTORY VIEW */
                    <div className="rounded-2xl border border-stone-200/80 bg-[#FAFBF9] p-3.5 sm:p-4 max-h-[340px] overflow-y-auto space-y-2.5">
                      {activeHistory.length === 0 ? (
                        <p className="text-xs text-stone-500 text-center py-6">
                          No history events recorded yet.
                        </p>
                      ) : (
                        activeHistory.map((evt) => (
                          <div
                            key={evt.id}
                            className="rounded-xl border border-stone-200/80 bg-white p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-stone-900">
                                {evt.action}
                              </p>
                              {evt.details && (
                                <p className="text-xs text-stone-600 leading-relaxed">
                                  {evt.details}
                                </p>
                              )}
                              <p className="text-[11px] text-stone-500">By {evt.actor}</p>
                            </div>
                            <span className="text-[11px] text-stone-500 tabular-nums whitespace-nowrap shrink-0">
                              {formatDateTimeLabel(evt.timestamp)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Action CTA */}
                {activeItem.treatment.status === 'Active' ? (
                  <div className="space-y-2.5">
                    {pendingFollowUpRequest && (
                      <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-stone-800">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-[#116B34] shrink-0" />
                          <span className="truncate">
                            Follow-up requested ({pendingFollowUpRequest.recommendedTimeframe}) ·{' '}
                            <span className="font-semibold text-[#116B34]">
                              Pending Admin Approval
                            </span>
                          </span>
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFollowUpModalOpen(true)}
                        className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-white hover:bg-[#EFF7F0] border border-[#2A9D49] text-[#116B34] text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <CalendarArrowDown className="w-[18px] h-[18px] shrink-0" />
                        <span>Request Follow-up</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCompleteModalOpen(true)}
                        className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
                      >
                        <CheckCircle2 className="w-[18px] h-[18px] shrink-0" />
                        <span>Complete Treatment</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-[#116B34]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Completed
                        {activeItem.treatment.completedAt
                          ? ` on ${formatDateTimeLabel(activeItem.treatment.completedAt)}`
                          : ''}
                        {activeItem.treatment.completedBy
                          ? ` by ${activeItem.treatment.completedBy}`
                          : ''}
                      </span>
                    </div>
                    {activeItem.treatment.completionNotes && (
                      <span className="text-stone-700">
                        {activeItem.treatment.completionNotes}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Update Treatment Plan Modal */}
      {editModalOpen && activeItem && (
        <UpdateTreatmentPlanModal
          treatment={activeItem.treatment}
          animal={activeItem.animal}
          defaultStartDate={todayISO}
          onClose={() => setEditModalOpen(false)}
          onSave={(payload) => updateTreatmentPlan(activeItem.treatment.id, payload)}
        />
      )}

      {/* Request Follow-up Modal */}
      {followUpModalOpen && activeItem && (
        <RequestFollowUpModal
          minDate={todayISO}
          onClose={() => setFollowUpModalOpen(false)}
          onSubmit={(payload) =>
            requestFollowUp({
              animalId: activeItem.animal.id,
              caseId: activeItem.treatment.caseId,
              examinationId: null,
              reason: payload.reason,
              recommendedTimeframe: payload.recommendedTimeframe,
              notes: payload.notes,
            })
          }
        />
      )}

      {/* Complete Treatment Confirmation Modal */}
      {completeModalOpen && activeItem && (
        <CompleteTreatmentModal
          animal={activeItem.animal}
          treatment={activeItem.treatment}
          onClose={() => setCompleteModalOpen(false)}
          onConfirm={async (notes) => {
            const res = await completeTreatment(activeItem.treatment.id, notes)
            if (res.ok) {
              setPrimaryTab('completed')
              setSelectedTreatmentId(activeItem.treatment.id)
            }
            return res
          }}
        />
      )}

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Treatment photo preview"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-stone-950/75 backdrop-blur-xs"
            onClick={() => setLightboxImage(null)}
          />
          <div className="relative z-10 max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-stone-200">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-700 truncate">
                {lightboxImage.caption || 'Treatment Update Photo'}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview"
                className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-stone-950 flex items-center justify-center max-h-[75vh]">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.caption || 'Treatment update photo'}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </VetLayout>
  )
}
