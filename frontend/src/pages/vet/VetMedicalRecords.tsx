import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Calendar,
  ChevronRight,
  ClipboardList,
  Dna,
  Download,
  ExternalLink,
  HeartPulse,
  History,
  Info,
  Lock,
  Pencil,
  Pill,
  Scale,
  Search,
  Stethoscope,
  Thermometer,
  Wind,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import ListPaginationFooter from '../../components/vet/ListPaginationFooter'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import { useVetData } from '../../context/VetDataContext'
import type {
  AnimalRecord,
  ExaminationRecord,
  MedicalCase,
  TreatmentRecord,
} from '../../types/veterinary'
import {
  downloadMedicalRecordPdf,
  type LinkedTreatmentSummary,
} from '../../utils/medicalRecordPdf'

const RECORDS_PAGE_SIZE = 5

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

function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return ''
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

function formatTreatmentDurationRange(treatment: LinkedTreatmentSummary): string {
  const parts: string[] = []
  if (treatment.startDate && treatment.endDate) {
    parts.push(`${formatShortMonthDay(treatment.startDate)} – ${formatDisplayDate(treatment.endDate)}`)
  } else if (treatment.startDate) {
    parts.push(`From ${formatDisplayDate(treatment.startDate)}`)
  }
  if (typeof treatment.durationDays === 'number' && treatment.durationDays > 0) {
    parts.push(`(${treatment.durationDays} ${treatment.durationDays === 1 ? 'day' : 'days'})`)
  }
  return parts.join(' ')
}

function parseMinutesFromTime(timeStr?: string): number {
  if (!timeStr) return 0
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
  if (!match) return 0
  let hours = Number(match[1])
  const minutes = Number(match[2])
  const meridiem = match[3]?.toUpperCase()
  if (meridiem === 'PM' && hours < 12) hours += 12
  if (meridiem === 'AM' && hours === 12) hours = 0
  return hours * 60 + minutes
}

function formatUnitValue(raw: string, unit: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (trimmed.toLowerCase().includes(unit.toLowerCase())) return trimmed
  return `${trimmed} ${unit}`
}

function resolveExaminationDerived(
  exam: ExaminationRecord,
  animal: AnimalRecord,
  caseMap: Map<string, MedicalCase>,
  treatmentsByCase: Map<string, TreatmentRecord[]>,
): {
  diagnosis?: string
  assessmentTitle?: string
  assessmentDetails?: string
  linkedTreatment: LinkedTreatmentSummary | null
  weightKg?: number
  temperatureC?: string
  heartRateBpm?: string
  respiratoryRateBpm?: string
} {
  const linkedCase = exam.caseId ? caseMap.get(exam.caseId) : undefined

  const diagnosis =
    exam.assessment?.diagnosis?.trim() || linkedCase?.diagnosis?.trim() || undefined

  let assessmentTitle: string | undefined
  let assessmentDetails: string | undefined

  if (exam.assessment) {
    assessmentTitle = exam.assessment.overallAssessment
    const detailsParts = [
      exam.assessment.findingsSummary?.trim(),
      exam.assessment.additionalRemarks?.trim(),
    ].filter((part): part is string => Boolean(part))
    const uniqueParts = detailsParts.filter(
      (part, index) =>
        part !== assessmentTitle &&
        detailsParts.findIndex((other) => other === part) === index,
    )
    if (uniqueParts.length > 0) {
      assessmentDetails = uniqueParts.join(' — ')
    }
  } else {
    assessmentTitle = exam.findingStatus
    assessmentDetails = exam.clinicalNotes?.trim() || undefined
  }

  let linkedTreatment: LinkedTreatmentSummary | null = null
  const caseTreatments = exam.caseId ? treatmentsByCase.get(exam.caseId) ?? [] : []

  if (exam.assessment?.treatmentPlan && exam.assessment.treatmentPlan.medicationName.trim()) {
    const plan = exam.assessment.treatmentPlan
    const matchedRecord =
      caseTreatments.find(
        (t) => t.medicationName.toLowerCase() === plan.medicationName.trim().toLowerCase(),
      ) ?? caseTreatments[0]
    linkedTreatment = {
      treatmentRecord: matchedRecord,
      treatmentName: plan.treatmentName?.trim() || matchedRecord?.treatmentName,
      medicationName: plan.medicationName.trim(),
      dosage: plan.dosage.trim(),
      frequency: plan.frequency.trim(),
      startDate: plan.startDate || matchedRecord?.startDate,
      endDate: plan.endDate || matchedRecord?.endDate,
      durationDays: plan.durationDays || matchedRecord?.durationDays,
      instructionsForKeeper:
        plan.instructionsForKeeper?.trim() || matchedRecord?.instructionsForKeeper,
      prescribedBy: matchedRecord?.prescribedByVet || exam.performedBy,
      status: matchedRecord?.status,
    }
  } else if (
    caseTreatments.length > 0 &&
    (exam.assessment?.overallAssessment === 'Requires Treatment' ||
      (!exam.assessment && exam.findingStatus === 'Requires Treatment'))
  ) {
    const rec = caseTreatments[0]
    linkedTreatment = {
      treatmentRecord: rec,
      treatmentName: rec.treatmentName,
      medicationName: rec.medicationName,
      dosage: rec.dosage,
      frequency: rec.frequency,
      startDate: rec.startDate,
      endDate: rec.endDate,
      durationDays: rec.durationDays,
      instructionsForKeeper: rec.instructionsForKeeper || rec.clinicalIndication,
      prescribedBy: rec.prescribedByVet,
      status: rec.status,
    }
  }

  const examWeight = exam.measurements?.weightKg
  const weightKg =
    typeof examWeight === 'number' && Number.isFinite(examWeight) && examWeight > 0
      ? examWeight
      : typeof animal.currentWeightKg === 'number' &&
          Number.isFinite(animal.currentWeightKg) &&
          animal.currentWeightKg > 0
        ? animal.currentWeightKg
        : undefined

  return {
    diagnosis,
    assessmentTitle,
    assessmentDetails,
    linkedTreatment,
    weightKg,
    temperatureC: exam.measurements?.temperatureC?.trim() || undefined,
    heartRateBpm: exam.measurements?.heartRateBpm?.trim() || undefined,
    respiratoryRateBpm: exam.measurements?.respiratoryRateBpm?.trim() || undefined,
  }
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

interface AnimalMedicalGroup {
  animal: AnimalRecord
  exams: ExaminationRecord[]
  latestExam: ExaminationRecord
  previousExams: ExaminationRecord[]
}

function ExaminationRecordModal({
  animal,
  examination,
  caseMap,
  treatmentsByCase,
  previousExams,
  allExaminations,
  animalTreatments,
  medicalCases,
  onClose,
  onOpenTreatment,
}: {
  animal: AnimalRecord
  examination: ExaminationRecord
  caseMap: Map<string, MedicalCase>
  treatmentsByCase: Map<string, TreatmentRecord[]>
  previousExams: ExaminationRecord[]
  allExaminations: ExaminationRecord[]
  animalTreatments: TreatmentRecord[]
  medicalCases: MedicalCase[]
  onClose: () => void
  onOpenTreatment: (summary: LinkedTreatmentSummary) => void
}) {
  const derived = resolveExaminationDerived(examination, animal, caseMap, treatmentsByCase)
  const pf = examination.physicalFindings
  const hasMeasurements =
    derived.weightKg !== undefined ||
    Boolean(derived.temperatureC) ||
    Boolean(derived.heartRateBpm) ||
    Boolean(derived.respiratoryRateBpm)

  const findingRows = pf
    ? [
        { label: 'General Appearance', value: pf.generalAppearance?.trim() },
        { label: 'Body Condition', value: pf.bodyCondition?.trim() },
        { label: 'Skin / Coat / Feathers', value: pf.skinCoatFeathers?.trim() },
        { label: 'Respiratory', value: pf.respiratory?.trim() },
        { label: 'Integument / Others', value: pf.integumentOthers?.trim() },
      ].filter((item): item is { label: string; value: string } => Boolean(item.value))
    : []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Examination record ${examination.id}`}
        className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFF7F0] border border-emerald-200/70 text-[#116B34] flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sora text-base sm:text-lg font-bold text-stone-900 truncate">
                Examination Record · {examination.examType}
              </h2>
              <p className="text-xs text-stone-500 truncate tabular-nums">
                {animal.id} {animal.name} · {formatDisplayDate(examination.scheduledDate)}
                {examination.scheduledTime ? ` · ${examination.scheduledTime}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                void downloadMedicalRecordPdf({
                  animal,
                  examination,
                  diagnosis: derived.diagnosis,
                  assessmentTitle: derived.assessmentTitle,
                  assessmentDetails: derived.assessmentDetails,
                  linkedTreatment: derived.linkedTreatment,
                  previousExams,
                  allExaminations,
                  animalTreatments,
                  medicalCases,
                })
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-xs font-semibold whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close examination record"
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Patient & Exam Overview */}
          <div className="rounded-xl border border-stone-200/80 bg-[#FAFBF9] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-stone-500">Patient</p>
              <p className="font-bold text-stone-900 mt-0.5">
                {animal.id} {animal.name} ({animal.species})
              </p>
            </div>
            <div>
              <p className="text-stone-500">Date & Time</p>
              <p className="font-semibold text-stone-900 mt-0.5 tabular-nums">
                {formatDisplayDate(examination.scheduledDate)}
                {examination.scheduledTime ? ` · ${examination.scheduledTime}` : ''}
              </p>
            </div>
            {examination.performedBy?.trim() && (
              <div>
                <p className="text-stone-500">Attending Veterinarian</p>
                <p className="font-semibold text-stone-900 mt-0.5">{examination.performedBy}</p>
              </div>
            )}
            <div>
              <p className="text-stone-500">Checkup Type</p>
              <p className="font-semibold text-stone-900 mt-0.5">{examination.examType}</p>
            </div>
            {examination.requestedBy?.trim() && (
              <div>
                <p className="text-stone-500">Requested By</p>
                <p className="font-medium text-stone-800 mt-0.5">{examination.requestedBy}</p>
              </div>
            )}
            {examination.reason?.trim() && (
              <div className="sm:col-span-2">
                <p className="text-stone-500">Reason / Concern</p>
                <p className="font-medium text-stone-800 mt-0.5">{examination.reason}</p>
              </div>
            )}
          </div>

          {/* Recorded Measurements */}
          {hasMeasurements && (
            <div className="space-y-2">
              <h3 className="font-sora text-xs font-bold text-stone-700">Recorded Measurements</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {derived.weightKg !== undefined && (
                  <div className="rounded-xl border border-emerald-200/80 bg-[#EFF7F0]/70 p-3">
                    <p className="text-[11px] text-stone-600">Weight</p>
                    <p className="text-sm font-bold text-stone-900 tabular-nums mt-0.5">
                      {derived.weightKg} kg
                    </p>
                  </div>
                )}
                {derived.temperatureC && (
                  <div className="rounded-xl border border-stone-200/80 bg-white p-3">
                    <p className="text-[11px] text-stone-600">Temperature</p>
                    <p className="text-sm font-bold text-stone-900 tabular-nums mt-0.5">
                      {formatUnitValue(derived.temperatureC, '°C')}
                    </p>
                  </div>
                )}
                {derived.heartRateBpm && (
                  <div className="rounded-xl border border-stone-200/80 bg-white p-3">
                    <p className="text-[11px] text-stone-600">Heart Rate</p>
                    <p className="text-sm font-bold text-stone-900 tabular-nums mt-0.5">
                      {formatUnitValue(derived.heartRateBpm, 'bpm')}
                    </p>
                  </div>
                )}
                {derived.respiratoryRateBpm && (
                  <div className="rounded-xl border border-stone-200/80 bg-white p-3">
                    <p className="text-[11px] text-stone-600">Respiratory Rate</p>
                    <p className="text-sm font-bold text-stone-900 tabular-nums mt-0.5">
                      {formatUnitValue(derived.respiratoryRateBpm, 'breaths/min')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Physical Findings */}
          {findingRows.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-sora text-xs font-bold text-stone-700">
                Physical Examination Findings
              </h3>
              <div className="rounded-xl border border-stone-200/80 divide-y divide-stone-100">
                {findingRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <span className="font-semibold text-stone-600">{row.label}</span>
                    <span className="text-stone-900 sm:text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Diagnosis & Assessment */}
          {(derived.diagnosis || derived.assessmentTitle || derived.assessmentDetails) && (
            <div className="space-y-2">
              <h3 className="font-sora text-xs font-bold text-stone-700">
                Diagnosis & Assessment
              </h3>
              <div className="rounded-xl border border-stone-200/80 p-3.5 space-y-2.5 text-xs">
                {derived.diagnosis && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-stone-600 min-w-[100px]">Diagnosis</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#EFF7F0] text-[#116B34] font-semibold">
                      {derived.diagnosis}
                    </span>
                  </div>
                )}
                {(derived.assessmentTitle || derived.assessmentDetails) && (
                  <div className="space-y-1">
                    {derived.assessmentTitle && (
                      <p className="font-semibold text-stone-900">{derived.assessmentTitle}</p>
                    )}
                    {derived.assessmentDetails && (
                      <p className="text-stone-700 leading-relaxed">{derived.assessmentDetails}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Linked Treatment Plan */}
          {derived.linkedTreatment && (
            <div className="space-y-2">
              <h3 className="font-sora text-xs font-bold text-stone-700">Linked Treatment Plan</h3>
              <button
                type="button"
                onClick={() => onOpenTreatment(derived.linkedTreatment!)}
                className="w-full rounded-xl bg-[#EFF7F0] hover:bg-[#E5F3E7] border border-emerald-200/80 p-3.5 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                    {derived.linkedTreatment.medicationName}
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5 truncate">
                    {[
                      derived.linkedTreatment.dosage,
                      derived.linkedTreatment.frequency,
                      formatTreatmentDurationRange(derived.linkedTreatment),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#116B34] shrink-0" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function LinkedTreatmentModal({
  animal,
  treatment,
  onClose,
  onNavigateToTreatments,
}: {
  animal: AnimalRecord
  treatment: LinkedTreatmentSummary
  onClose: () => void
  onNavigateToTreatments: () => void
}) {
  const durationLabel = formatTreatmentDurationRange(treatment)
  const logs = treatment.treatmentRecord?.administrationLogs ?? []

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Linked Treatment Plan Details"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] border border-emerald-200/70 text-[#116B34] flex items-center justify-center shrink-0">
              <Pill className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sora text-base font-bold text-stone-900 truncate">
                Treatment Plan Details
              </h2>
              <p className="text-xs text-stone-500 truncate">
                {animal.id} {animal.name} · {animal.species}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close treatment plan details"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="rounded-xl border border-stone-200/80 divide-y divide-stone-100 text-xs sm:text-[13px]">
            {treatment.treatmentName && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-600">Treatment</span>
                <span className="font-semibold text-stone-900">{treatment.treatmentName}</span>
              </div>
            )}
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-semibold text-stone-600">Medication</span>
              <span className="font-bold text-stone-900">{treatment.medicationName}</span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-semibold text-stone-600">Dosage</span>
              <span className="text-stone-900 tabular-nums">{treatment.dosage}</span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="font-semibold text-stone-600">Frequency</span>
              <span className="text-stone-900">{treatment.frequency}</span>
            </div>
            {durationLabel && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-600">Duration</span>
                <span className="text-stone-900 tabular-nums">{durationLabel}</span>
              </div>
            )}
            {treatment.prescribedBy && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-600">Prescribed By</span>
                <span className="text-stone-900">{treatment.prescribedBy}</span>
              </div>
            )}
            {treatment.status && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-600">Status</span>
                <span className="font-semibold text-[#116B34]">
                  {treatment.status === 'Active' ? 'Ongoing' : treatment.status}
                </span>
              </div>
            )}
          </div>

          {treatment.instructionsForKeeper && (
            <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/70 p-3.5 space-y-1 text-xs">
              <p className="inline-flex items-center gap-1.5 font-bold text-[#116B34]">
                <Info className="w-3.5 h-3.5" />
                <span>Instructions for Keeper</span>
              </p>
              <p className="text-stone-800 leading-relaxed">{treatment.instructionsForKeeper}</p>
            </div>
          )}

          {logs.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-sora text-xs font-bold text-stone-700">
                Administration Logs ({logs.length})
              </h3>
              <div className="space-y-2">
                {logs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-stone-200/80 bg-[#FAFBF9] px-3.5 py-2.5 text-xs flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-stone-900">{log.doseGiven}</p>
                      <p className="text-stone-500 mt-0.5">
                        {log.administeredBy}
                        {log.notes ? ` · ${log.notes}` : ''}
                      </p>
                    </div>
                    <span className="text-[11px] text-stone-500 tabular-nums whitespace-nowrap">
                      {log.administeredAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
          {treatment.treatmentRecord && (
            <button
              type="button"
              onClick={onNavigateToTreatments}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-xs font-semibold"
            >
              <span>Open in Treatments</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function WeightHistoryModal({
  animal,
  onClose,
}: {
  animal: AnimalRecord
  onClose: () => void
}) {
  const entries = animal.weightHistory ?? []

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Weight History"
        className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] border border-emerald-200/70 text-[#116B34] flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">Weight History</h2>
              <p className="text-xs text-stone-500">
                {animal.id} {animal.name} · Recorded weights
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close weight history"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
          {entries.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-6">
              No previous weight records saved for {animal.name}.
            </p>
          ) : (
            entries.map((entry, idx) => (
              <div
                key={`${entry.date}-${entry.weightKg}-${idx}`}
                className="p-3.5 rounded-xl bg-[#FAFBF9] border border-stone-200/80 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-stone-900 tabular-nums">
                    {formatDisplayDate(entry.date)}
                  </p>
                  {entry.note && <p className="text-xs text-stone-600">{entry.note}</p>}
                  {entry.recordedBy && (
                    <p className="text-[11px] text-stone-500">Recorded by {entry.recordedBy}</p>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF7F0] border border-emerald-200/80 text-xs font-bold text-[#116B34] tabular-nums shrink-0">
                  {entry.weightKg} kg
                </span>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-stone-100 bg-stone-50/60 flex items-center justify-between gap-3">
          <span className="text-[11px] text-stone-500 inline-flex items-center gap-1">
            <Lock className="w-3 h-3" />
            Read-only clinical weight log
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default function VetMedicalRecords() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { data, loading, error, reload } = useVetData()

  const animalIdParam = searchParams.get('animalId')
  const urlKey = animalIdParam ?? ''

  const [navState, setNavState] = useState<{
    urlKey: string
    selectedAnimalId?: string | null
    mobileDetailOpen?: boolean
  }>({ urlKey })

  const scopedNav = navState.urlKey === urlKey ? navState : null
  const selectedAnimalId: string | null =
    scopedNav && 'selectedAnimalId' in scopedNav
      ? (scopedNav.selectedAnimalId ?? null)
      : animalIdParam
  const mobileDetailOpen: boolean =
    scopedNav?.mobileDetailOpen ?? Boolean(animalIdParam)

  const setSelectedAnimalId = (value: string | null) =>
    setNavState((prev) => ({
      ...(prev.urlKey === urlKey ? prev : { urlKey }),
      urlKey,
      selectedAnimalId: value,
    }))
  const setMobileDetailOpen = (value: boolean) =>
    setNavState((prev) => ({
      ...(prev.urlKey === urlKey ? prev : { urlKey }),
      urlKey,
      mobileDetailOpen: value,
    }))

  const [searchQuery, setSearchQuery] = useState('')
  const [pageState, setPageState] = useState<{ key: string; page: number } | null>(null)

  const [inspectedExam, setInspectedExam] = useState<ExaminationRecord | null>(null)
  const [inspectedTreatment, setInspectedTreatment] = useState<LinkedTreatmentSummary | null>(
    null,
  )
  const [weightHistoryOpen, setWeightHistoryOpen] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const caseMap = useMemo(
    () => new Map((data?.medicalCases ?? []).map((c) => [c.id, c])),
    [data],
  )

  const treatmentsByCase = useMemo(() => {
    const map = new Map<string, TreatmentRecord[]>()
    for (const trt of data?.treatments ?? []) {
      const existing = map.get(trt.caseId) ?? []
      existing.push(trt)
      map.set(trt.caseId, existing)
    }
    return map
  }, [data])

  const animalGroups = useMemo<AnimalMedicalGroup[]>(() => {
    if (!data) return []

    const animalMap = new Map(data.animals.map((a) => [a.id, a]))
    const grouped = new Map<string, ExaminationRecord[]>()
    const seenExamIds = new Set<string>()

    data.examinations.forEach((exam, idx) => {
      if (exam.status !== 'Completed') return
      if (seenExamIds.has(exam.id)) return
      const animal = animalMap.get(exam.animalId)
      if (!animal || animal.archived) return
      seenExamIds.add(exam.id)

      const list = grouped.get(animal.id) ?? []
      list.push({ ...exam, _order: idx } as ExaminationRecord & { _order: number })
      grouped.set(animal.id, list)
    })

    const groups: AnimalMedicalGroup[] = []

    for (const [animalId, rawExams] of grouped.entries()) {
      const animal = animalMap.get(animalId)
      if (!animal) continue

      const sorted = [...rawExams].sort((a, b) => {
        const dateCmp = (b.scheduledDate || '').localeCompare(a.scheduledDate || '')
        if (dateCmp !== 0) return dateCmp
        const orderA = (a as ExaminationRecord & { _order?: number })._order ?? 0
        const orderB = (b as ExaminationRecord & { _order?: number })._order ?? 0
        if (orderA !== orderB) return orderA - orderB
        return parseMinutesFromTime(b.scheduledTime) - parseMinutesFromTime(a.scheduledTime)
      })

      const cleanExams = sorted.map((item) => {
        const copy = { ...item }
        delete (copy as { _order?: number })._order
        return copy
      })

      groups.push({
        animal,
        exams: cleanExams,
        latestExam: cleanExams[0],
        previousExams: cleanExams.slice(1),
      })
    }

    groups.sort((a, b) =>
      (b.latestExam.scheduledDate || '').localeCompare(a.latestExam.scheduledDate || ''),
    )

    return groups
  }, [data])

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return animalGroups
    return animalGroups.filter(({ animal, exams }) => {
      if (
        animal.id.toLowerCase().includes(q) ||
        animal.name.toLowerCase().includes(q) ||
        animal.species.toLowerCase().includes(q)
      ) {
        return true
      }
      return exams.some((ex) => {
        const diag = ex.assessment?.diagnosis || (ex.caseId ? caseMap.get(ex.caseId)?.diagnosis : '')
        return Boolean(
          ex.examType.toLowerCase().includes(q) ||
            (diag && diag.toLowerCase().includes(q)),
        )
      })
    })
  }, [animalGroups, searchQuery, caseMap])

  const filterKey = searchQuery
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / RECORDS_PAGE_SIZE))
  const defaultPageForSelection = useMemo(() => {
    if (!selectedAnimalId) return 1
    const idx = filteredGroups.findIndex((g) => g.animal.id === selectedAnimalId)
    return idx >= 0 ? Math.floor(idx / RECORDS_PAGE_SIZE) + 1 : 1
  }, [filteredGroups, selectedAnimalId])

  const safePage = Math.min(
    pageState && pageState.key === filterKey ? pageState.page : defaultPageForSelection,
    totalPages,
  )

  const paginatedGroups = useMemo(() => {
    const start = (safePage - 1) * RECORDS_PAGE_SIZE
    return filteredGroups.slice(start, start + RECORDS_PAGE_SIZE)
  }, [filteredGroups, safePage])

  const activeGroup = useMemo(() => {
    if (selectedAnimalId) {
      const match = filteredGroups.find((g) => g.animal.id === selectedAnimalId)
      if (match) return match
    }
    return paginatedGroups[0] ?? filteredGroups[0] ?? null
  }, [selectedAnimalId, filteredGroups, paginatedGroups])

  const activeDerived = useMemo(() => {
    if (!activeGroup) return null
    return resolveExaminationDerived(
      activeGroup.latestExam,
      activeGroup.animal,
      caseMap,
      treatmentsByCase,
    )
  }, [activeGroup, caseMap, treatmentsByCase])

  const activeAnimalTreatments = useMemo(() => {
    if (!activeGroup || !data) return []
    return data.treatments.filter((t) => t.animalId === activeGroup.animal.id)
  }, [activeGroup, data])

  const activeAnimalCases = useMemo(() => {
    if (!activeGroup || !data) return []
    return data.medicalCases.filter((c) => c.animalId === activeGroup.animal.id)
  }, [activeGroup, data])

  const handleHeaderSelectAnimal = (animalId: string) => {
    const matchIdx = animalGroups.findIndex((g) => g.animal.id === animalId)
    if (matchIdx >= 0) {
      const match = animalGroups[matchIdx]
      setSearchQuery('')
      setPageState({
        key: '',
        page: Math.floor(matchIdx / RECORDS_PAGE_SIZE) + 1,
      })
      setSelectedAnimalId(match.animal.id)
      setMobileDetailOpen(true)
    } else {
      const targetAnimal = data?.animals.find((a) => a.id === animalId)
      if (targetAnimal) {
        setSearchQuery(targetAnimal.name)
      }
    }
  }

  const hasAnyMeasurement = Boolean(
    activeDerived &&
      (activeDerived.weightKg !== undefined ||
        activeDerived.temperatureC ||
        activeDerived.heartRateBpm ||
        activeDerived.respiratoryRateBpm),
  )

  const hasDiagnosisOrAssessment = Boolean(
    activeDerived &&
      (activeDerived.diagnosis ||
        activeDerived.assessmentTitle ||
        activeDerived.assessmentDetails),
  )

  const hasWeightHistory = Boolean(
    activeGroup && (activeGroup.animal.weightHistory?.length ?? 0) > 0,
  )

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
            <div className="h-10 w-full bg-stone-100 rounded-full" />
            <div className="space-y-3 pt-2">
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
              <div className="h-16 bg-stone-100 rounded-2xl" />
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-7 bg-white rounded-2xl border border-stone-200/75 p-6 space-y-4 animate-pulse">
            <div className="h-8 w-52 bg-stone-200 rounded-lg" />
            <div className="h-24 bg-stone-100 rounded-2xl" />
            <div className="h-44 bg-stone-100 rounded-2xl" />
          </div>
        </div>
      ) : error && !data ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-8">
          <p className="font-sora text-base font-bold text-stone-900">
            Unable to load Medical Records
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
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] gap-5 items-stretch">
          {/* LEFT PANEL: MEDICAL RECORDS LIST */}
          <section
            className={`bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 sm:p-6 ${
              mobileDetailOpen && activeGroup ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Header */}
            <div className="flex items-start gap-3 mb-4 sm:mb-5">
              <div className="w-11 h-11 rounded-full bg-[#EFF7F0] border border-emerald-200/60 text-[#116B34] flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-sora text-xl sm:text-[26px] font-extrabold tracking-tight text-stone-900 leading-tight">
                  Medical Records
                </h1>
                <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                  View and manage the medical records of animals.
                </p>
              </div>
            </div>

            {/* Search bar inside list panel */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search animal (ID or name)..."
                aria-label="Filter medical records by animal ID or name"
                className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-full border border-stone-200/90 bg-white text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear medical records search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Animals with Completed Examinations */}
            <div className="space-y-2.5">
              {filteredGroups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAFBF9] px-5 py-10 text-center space-y-2">
                  <ClipboardList className="w-7 h-7 text-stone-300 mx-auto" />
                  <p className="font-sora text-sm font-bold text-stone-800">
                    {searchQuery.trim()
                      ? 'No matching medical records found'
                      : 'No completed medical records yet'}
                  </p>
                  <p className="text-xs text-stone-500 max-w-xs mx-auto">
                    {searchQuery.trim()
                      ? 'Try searching by a different animal ID, name, or species.'
                      : 'Completed examinations saved from Clinical Tasks will appear here automatically.'}
                  </p>
                </div>
              ) : (
                paginatedGroups.map(({ animal, latestExam }) => {
                  const isSelected = activeGroup?.animal.id === animal.id
                  return (
                    <button
                      key={animal.id}
                      type="button"
                      onClick={() => {
                        setSelectedAnimalId(animal.id)
                        setMobileDetailOpen(true)
                      }}
                      className={`w-full text-left rounded-2xl border p-3 sm:p-3.5 transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#52B366] bg-[#EFF7F0]/65 ring-1 ring-[#52B366]/35 shadow-2xs'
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
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-stone-500">Last Exam:</p>
                        <p className="text-xs font-semibold text-stone-900 tabular-nums mt-0.5">
                          {formatDisplayDate(latestExam.scheduledDate)}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            <ListPaginationFooter
              totalItems={filteredGroups.length}
              currentPage={safePage}
              pageSize={RECORDS_PAGE_SIZE}
              itemLabel={filteredGroups.length === 1 ? 'animal' : 'animals'}
              ariaLabel="Medical records pagination"
              onPageChange={(page) => setPageState({ key: filterKey, page })}
            />
          </section>

          {/* RIGHT PANEL: MEDICAL RECORD DETAILS */}
          <section
            className={`bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 sm:p-6 ${
              mobileDetailOpen && activeGroup ? 'block' : 'hidden lg:block'
            }`}
          >
            {!activeGroup || !activeDerived ? (
              <div className="py-16 px-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center mx-auto">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Select an Animal Record
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto">
                  Choose an animal from the list to view its saved clinical examinations,
                  measurements, treatment plans, and medical history.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Details Header with Download PDF Button (No Print button) */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileDetailOpen(false)}
                      aria-label="Back to medical records list"
                      className="lg:hidden p-1.5 -ml-1 rounded-lg text-stone-600 hover:bg-stone-100"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <ClipboardList className="w-5 h-5 text-[#116B34] shrink-0" />
                    <h2 className="font-sora text-lg sm:text-[20px] font-extrabold text-stone-900 truncate">
                      Medical Record Details
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => {
                      if (downloadingPdf) return
                      setDownloadingPdf(true)
                      void downloadMedicalRecordPdf({
                        animal: activeGroup.animal,
                        examination: activeGroup.latestExam,
                        diagnosis: activeDerived.diagnosis,
                        assessmentTitle: activeDerived.assessmentTitle,
                        assessmentDetails: activeDerived.assessmentDetails,
                        linkedTreatment: activeDerived.linkedTreatment,
                        previousExams: activeGroup.previousExams,
                        allExaminations: activeGroup.exams,
                        animalTreatments: activeAnimalTreatments,
                        medicalCases: activeAnimalCases,
                      }).finally(() => setDownloadingPdf(false))
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-65 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
                  </button>
                </div>

                {/* Animal Summary Header (Static info — NO arrows) */}
                <div className="flex items-center gap-3.5 pb-0.5">
                  <AnimalPhoto
                    src={activeGroup.animal.image}
                    name={activeGroup.animal.name}
                    className="w-[88px] h-[64px] rounded-xl border border-stone-200/80"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-sora text-base sm:text-[19px] font-extrabold text-stone-900 truncate">
                      {activeGroup.animal.id} {activeGroup.animal.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#2D4A6D]">
                      <span className="inline-flex items-center gap-1.5">
                        <Dna className="w-3.5 h-3.5 text-[#2D4A6D]/70 shrink-0" />
                        <span>{activeGroup.animal.species}</span>
                      </span>
                      {activeGroup.animal.age && (
                        <>
                          <span aria-hidden="true" className="text-stone-300">
                            |
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#2D4A6D]/70 shrink-0" />
                            <span>{activeGroup.animal.age}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Examination & Diagnosis/Assessment 2-Column Row */}
                <div
                  className={`grid grid-cols-1 ${
                    hasDiagnosisOrAssessment
                      ? 'md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]'
                      : ''
                  } gap-3.5`}
                >
                  {/* Examination Card */}
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                        Examination
                      </h3>
                    </div>

                    <div className="space-y-2 text-xs sm:text-[13px]">
                      {/* Examination Date (Static — NO arrow) */}
                      <div className="grid grid-cols-[84px_1fr] items-center gap-2">
                        <span className="font-bold text-stone-900">Date</span>
                        <span className="text-[#1E3A5F] tabular-nums">
                          {formatDisplayDate(activeGroup.latestExam.scheduledDate)}
                          {activeGroup.latestExam.scheduledTime
                            ? ` • ${activeGroup.latestExam.scheduledTime}`
                            : ''}
                        </span>
                      </div>

                      {/* Attending Veterinarian (Static — NO arrow, uses actual saved name) */}
                      {activeGroup.latestExam.performedBy?.trim() && (
                        <div className="grid grid-cols-[84px_1fr] items-center gap-2">
                          <span className="font-bold text-stone-900">Veterinarian</span>
                          <span className="text-[#1E3A5F] truncate">
                            {activeGroup.latestExam.performedBy}
                          </span>
                        </div>
                      )}

                      {/* Checkup Type (Static — NO arrow) */}
                      {activeGroup.latestExam.examType && (
                        <div className="grid grid-cols-[84px_1fr] items-center gap-2">
                          <span className="font-bold text-stone-900">Type</span>
                          <span className="text-[#1E3A5F]">{activeGroup.latestExam.examType}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Diagnosis & Assessment Card (Hidden if neither diagnosis nor assessment exists) */}
                  {hasDiagnosisOrAssessment && (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#116B34] shrink-0" />
                        <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                          Diagnosis & Assessment
                        </h3>
                      </div>

                      <div className="space-y-2.5 text-xs">
                        {activeDerived.diagnosis && (
                          <div className="grid grid-cols-[84px_1fr] items-center gap-2">
                            <span className="font-bold text-stone-900">Diagnosis</span>
                            <div className="rounded-xl bg-[#EFF7F0] px-3 py-1.5 font-semibold text-[#116B34]">
                              {activeDerived.diagnosis}
                            </div>
                          </div>
                        )}

                        {(activeDerived.assessmentDetails || activeDerived.assessmentTitle) && (
                          <div className="grid grid-cols-[84px_1fr] items-start gap-2">
                            <span className="font-bold text-stone-900 pt-1.5">Assessment</span>
                            <div className="rounded-xl bg-[#EEF2F7] px-3 py-2 text-[#1E3A5F] leading-relaxed">
                              {activeDerived.assessmentDetails || activeDerived.assessmentTitle}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Treatment Plan Card (Shown ONLY when a treatment is linked to the examination) */}
                {activeDerived.linkedTreatment && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                        Treatment Plan
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectedTreatment(activeDerived.linkedTreatment)}
                      className="w-full rounded-xl bg-[#EFF7F0] hover:bg-[#E4F2E6] border border-emerald-200/70 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Pencil className="w-4 h-4 text-[#116B34] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                            {activeDerived.linkedTreatment.medicationName}
                          </p>
                          <p className="text-xs text-stone-700 mt-0.5 truncate tabular-nums">
                            {[
                              activeDerived.linkedTreatment.dosage,
                              activeDerived.linkedTreatment.frequency,
                              formatTreatmentDurationRange(activeDerived.linkedTreatment),
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-stone-700 shrink-0" />
                    </button>
                  </div>
                )}

                {/* Measurements Card (Shown ONLY when at least one recorded measurement exists) */}
                {hasAnyMeasurement && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                        Measurements
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {activeDerived.weightKg !== undefined &&
                        (hasWeightHistory ? (
                          <button
                            type="button"
                            onClick={() => setWeightHistoryOpen(true)}
                            className="rounded-xl border border-[#3DA85C] bg-[#EFF7F0]/80 hover:bg-[#E4F2E6] px-2.5 py-2.5 flex items-center justify-between gap-1.5 text-left transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Scale className="w-5 h-5 text-[#116B34] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-stone-700 whitespace-nowrap">
                                  Current Weight
                                </p>
                                <p className="text-sm sm:text-[15px] font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                                  {activeDerived.weightKg} kg
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-stone-800 shrink-0" />
                          </button>
                        ) : (
                          <div className="rounded-xl border border-[#3DA85C] bg-[#EFF7F0]/80 px-2.5 py-2.5 flex items-center gap-2">
                            <Scale className="w-5 h-5 text-[#116B34] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-stone-700 whitespace-nowrap">
                                Current Weight
                              </p>
                              <p className="text-sm sm:text-[15px] font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                                {activeDerived.weightKg} kg
                              </p>
                            </div>
                          </div>
                        ))}

                      {activeDerived.temperatureC && (
                        <div className="rounded-xl border border-stone-200/80 bg-[#F8FAFC] px-2.5 py-2.5 flex items-center gap-2">
                          <Thermometer className="w-5 h-5 text-[#116B34] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-stone-600 whitespace-nowrap">
                              Temperature
                            </p>
                            <p className="text-sm sm:text-[15px] font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                              {formatUnitValue(activeDerived.temperatureC, '°C')}
                            </p>
                          </div>
                        </div>
                      )}

                      {activeDerived.heartRateBpm && (
                        <div className="rounded-xl border border-stone-200/80 bg-[#F8FAFC] px-2.5 py-2.5 flex items-center gap-2">
                          <HeartPulse className="w-5 h-5 text-[#116B34] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-stone-600 whitespace-nowrap">
                              Heart Rate
                            </p>
                            <p className="text-sm sm:text-[15px] font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                              {formatUnitValue(activeDerived.heartRateBpm, 'bpm')}
                            </p>
                          </div>
                        </div>
                      )}

                      {activeDerived.respiratoryRateBpm && (
                        <div className="rounded-xl border border-stone-200/80 bg-[#F8FAFC] px-2.5 py-2.5 flex items-center gap-2">
                          <Wind className="w-5 h-5 text-[#116B34] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-stone-600 whitespace-nowrap">
                              Respiratory Rate
                            </p>
                            <p className="text-sm sm:text-[15px] font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                              {formatUnitValue(activeDerived.respiratoryRateBpm, 'bpm')}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Medical History Card (Previous examination records with date, type, and clickable arrow) */}
                {activeGroup.previousExams.length > 0 && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
                        Medical History
                      </h3>
                    </div>

                    <div className="space-y-2">
                      {activeGroup.previousExams.map((prevExam) => (
                        <button
                          key={prevExam.id}
                          type="button"
                          onClick={() => setInspectedExam(prevExam)}
                          className="w-full rounded-xl border border-stone-200/80 bg-[#FAFBFD] hover:border-emerald-300 hover:bg-[#EFF7F0]/50 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors"
                        >
                          <div className="flex items-center gap-6 sm:gap-10 min-w-0 text-xs sm:text-[13px]">
                            <span className="font-medium text-stone-700 tabular-nums shrink-0 min-w-[92px]">
                              {formatDisplayDate(prevExam.scheduledDate)}
                            </span>
                            <span className="font-semibold text-stone-900 truncate">
                              {prevExam.examType}
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-700 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Full Examination Record Modal (from Medical History >) */}
      {inspectedExam && activeGroup && (
        <ExaminationRecordModal
          animal={activeGroup.animal}
          examination={inspectedExam}
          caseMap={caseMap}
          treatmentsByCase={treatmentsByCase}
          previousExams={activeGroup.exams.filter((e) => e.id !== inspectedExam.id)}
          allExaminations={activeGroup.exams}
          animalTreatments={activeAnimalTreatments}
          medicalCases={activeAnimalCases}
          onClose={() => setInspectedExam(null)}
          onOpenTreatment={(summary) => setInspectedTreatment(summary)}
        />
      )}

      {/* Linked Treatment Details Modal (from Treatment Plan >) */}
      {inspectedTreatment && activeGroup && (
        <LinkedTreatmentModal
          animal={activeGroup.animal}
          treatment={inspectedTreatment}
          onClose={() => setInspectedTreatment(null)}
          onNavigateToTreatments={() => {
            setInspectedTreatment(null)
            navigate('/vet/treatments')
          }}
        />
      )}

      {/* Weight History Modal (from Current Weight >) */}
      {weightHistoryOpen && activeGroup && (
        <WeightHistoryModal
          animal={activeGroup.animal}
          onClose={() => setWeightHistoryOpen(false)}
        />
      )}
    </VetLayout>
  )
}
