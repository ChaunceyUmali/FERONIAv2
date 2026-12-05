import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bandage,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Cloud,
  Dna,
  Edit3,
  Eye,
  Feather,
  FolderOpen,
  Heart,
  HeartPulse,
  Info,
  MapPin,
  PawPrint,
  Pill,
  Plus,
  RefreshCw,
  Scale,
  Stethoscope,
  Thermometer,
  Wind,
  X,
} from 'lucide-react'
import { useVetData } from '../../context/VetDataContext'
import {
  clearRemoteExaminationDraft,
  syncExaminationDraft,
} from '../../services/vetService'
import type {
  AnimalRecord,
  AttentionPriority,
  ExamStatus,
  ExamType,
  ExaminationRecord,
  FindingStatus,
  MedicalCase,
  ObservationReport,
  OverallAssessmentOption,
  StandardizedCheckupType,
} from '../../types/veterinary'
import {
  STANDARDIZED_CHECKUP_TYPES,
  standardizeCheckupType,
} from '../../utils/clinicalTasks'

interface NewExaminationModalProps {
  isOpen: boolean
  initialAnimalId?: string | null
  initialCaseId?: string | null
  existingExamination?: ExaminationRecord | null
  steppedWorkflow?: boolean
  followUpIdToComplete?: string | null
  requestedBy?: string | null
  checkupReason?: string | null
  linkedObservation?: ObservationReport | null
  onClose: () => void
  onCreated?: (examId: string) => void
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

function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return 'Not recorded'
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

function formatReportedAt(raw: string): string {
  const spaceIdx = raw.indexOf(' ')
  if (spaceIdx === -1) return formatDisplayDate(raw)
  return `${formatDisplayDate(raw.slice(0, spaceIdx))} • ${raw.slice(spaceIdx + 1)}`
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

function formatShortMonthDay(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) return isoDate
  return `${MONTHS_SHORT[monthIdx]} ${day}`
}

function getSpeciesCategory(speciesType: string): 'avian' | 'reptile' | 'mammal' {
  const lower = speciesType.toLowerCase()
  if (lower.includes('avian') || lower.includes('bird') || lower.includes('raptor')) {
    return 'avian'
  }
  if (lower.includes('reptile') || lower.includes('snake') || lower.includes('lizard')) {
    return 'reptile'
  }
  return 'mammal'
}

function getSpeciesVitalHints(animal?: AnimalRecord) {
  const category = getSpeciesCategory(animal?.speciesType || '')
  const weightPlaceholder =
    animal?.currentWeightKg !== undefined ? `e.g., ${animal.currentWeightKg}` : 'e.g., 12.5'

  if (category === 'avian') {
    return {
      category,
      note: 'Avian — temperature, heart rate & respiratory rate are optional if restraint is contraindicated.',
      weightPlaceholder,
      tempPlaceholder: 'e.g., 40.5',
      hrPlaceholder: 'e.g., 140–240',
      rrPlaceholder: 'e.g., 15–40',
    }
  }
  if (category === 'reptile') {
    return {
      category,
      note: 'Reptile (ectothermic) — vitals beyond weight are optional based on handling safety.',
      weightPlaceholder,
      tempPlaceholder: 'e.g., 28.5',
      hrPlaceholder: 'e.g., 30–65',
      rrPlaceholder: 'e.g., 2–8',
    }
  }
  const isSmallPrimate = animal?.species.toLowerCase().includes('tarsier')
  return {
    category,
    note: 'Mammal — record vital signs as safely measurable during exam.',
    weightPlaceholder,
    tempPlaceholder: isSmallPrimate ? 'e.g., 35.5' : 'e.g., 38.5',
    hrPlaceholder: isSmallPrimate ? 'e.g., 160–220' : 'e.g., 60–100',
    rrPlaceholder: isSmallPrimate ? 'e.g., 25–45' : 'e.g., 10–30',
  }
}

function getFindingsOptions(category: 'avian' | 'reptile' | 'mammal', checkupType: StandardizedCheckupType) {
  const generalAppearance = [
    'Alert, bright, and responsive',
    'Quiet but alert and responsive',
    'Mildly lethargic / reduced activity',
    'Agitated / defensive during handling',
    'Weak / depressed responsiveness',
    ...(checkupType === 'Follow-up Checkup'
      ? ['Improved alertness compared to prior visit']
      : []),
  ]

  const bodyCondition =
    category === 'avian'
      ? [
          'Well-muscled pectoral/keel score (3/5)',
          'Slightly thin keel prominence (2/5)',
          'Prominent keel / underweight (1/5)',
          'Adequate / slightly above ideal (4/5)',
        ]
      : category === 'reptile'
        ? [
            'Ideal muscle tone & dorsal fat stores (3/5)',
            'Mildly reduced tail-base/dorsal mass (2/5)',
            'Prominent spine & ribs / thin (1/5)',
            'Well-conditioned / robust (4/5)',
          ]
        : [
            'Ideal / well-muscled (BCS 3/5)',
            'Slightly thin (BCS 2/5)',
            'Underweight / emaciated (BCS 1/5)',
            'Overweight (BCS 4/5)',
          ]

  const skinCoatFeathers =
    category === 'avian'
      ? [
          'Smooth, clean plumage — no mites or feather loss',
          'Mild feather ruffling / stress bars noted',
          'Broken flight feathers or localized plucking',
          'Scaly skin / pododermatitis lesion observed',
        ]
      : category === 'reptile'
        ? [
            'Intact, clean scales — normal shed cycle',
            'Retained shed / mild dysecdysis',
            'Superficial scale abrasion / healing scuff',
            'Focal swelling, blister, or laceration noted',
          ]
        : [
            'Clean, intact coat and skin — no lesions',
            'Mild dry coat / superficial flaking',
            'Localized alopecia or dermatitis',
            'Visible abrasion, swelling, or ectoparasites',
          ]

  const respiratory =
    category === 'avian'
      ? [
          'Clear nares & smooth air-sac effort',
          'Mildly elevated rate with handling',
          'Subtle tail-bobbing or nasal discharge',
          'Audible wheeze or labored open-beak breathing',
        ]
      : category === 'reptile'
        ? [
            'Quiet, unlabored glottal & rib excursions',
            'Clear nares — normal resting respiratory pause',
            'Mucous bubbles or subtle open-mouth gape',
            'Labored respiratory effort / wheeze noted',
          ]
        : [
            'Normal rate & effort — clear lung sounds',
            'Mild tachypnea (handling-related)',
            'Mild nasal discharge or lower airway wheeze',
            'Labored breathing / respiratory distress',
          ]

  return {
    generalAppearance,
    bodyCondition,
    skinCoatFeathers,
    respiratory,
  }
}

function ModalCheckupTypeBadge({ checkupType }: { checkupType: StandardizedCheckupType }) {
  if (checkupType === 'Follow-up Checkup') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/70 whitespace-nowrap">
        <RefreshCw className="w-3 h-3 shrink-0" />
        Follow-up Checkup
      </span>
    )
  }
  if (checkupType === 'Initial Checkup') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF7F0] text-[#116B34] border border-emerald-200/70 whitespace-nowrap">
        <Plus className="w-3 h-3 shrink-0" />
        Initial Checkup
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF7F0] text-[#116B34] border border-emerald-200/70 whitespace-nowrap">
      <Heart className="w-3 h-3 fill-current shrink-0" />
      Routine Checkup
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
        className={`${className} bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#116B34] font-sora font-bold text-sm shrink-0`}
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

function getDiagnosisSuggestions(category: 'avian' | 'reptile' | 'mammal'): string[] {
  const base = [
    'Decreased Appetite',
    'Clinically healthy — no abnormalities detected',
    'Mild nutritional inappetence',
    'Minor soft tissue abrasion / superficial wound',
    'Mild dehydration / environmental stress',
    'Mild upper respiratory tract irritation',
    'Ectoparasite infestation (suspected)',
    'Gastrointestinal upset / transient enteritis',
    'Musculoskeletal strain / mild lameness',
  ]
  if (category === 'avian') {
    return [
      ...base,
      'Plumage stress bars / feather damage',
      'Pododermatitis (early stage)',
      'Others',
    ]
  }
  if (category === 'reptile') {
    return [
      ...base,
      'Dysecdysis (retained shed)',
      'Superficial scale trauma',
      'Others',
    ]
  }
  return [
    ...base,
    'Localized dermatitis / alopecia',
    'Dental tartar / mild gingivitis',
    'Others',
  ]
}

const TREATMENT_NAME_OPTIONS = [
  'Supportive Care',
  'Antimicrobial Therapy',
  'Pain & Anti-Inflammatory',
  'Fluid & Electrolyte Therapy',
  'Wound Care & Dressing',
  'Antiparasitic Protocol',
  'Nutritional Supplementation',
  'Respiratory Support',
]

const MEDICATION_SUGGESTIONS = [
  'Appetite Stimulant',
  'Enrofloxacin (Baytril)',
  'Meloxicam',
  "Lactated Ringer's (SubQ/IV)",
  'Chlorhexidine Lavage & Topical Ointment',
  'Vitamin B-Complex',
  'Ivermectin',
  'Nebulization (Saline)',
  'Oral Rehydration Solution',
  'Others',
]

const FREQUENCY_OPTIONS = [
  'Once daily',
  'Twice daily (BID)',
  'Every 8 hours (TID)',
  'Every 12 hours',
  'Every 48 hours',
  'Single dose',
  'As needed (PRN)',
]

function ExaminationAnimalSidebar({
  animal,
  checkupType,
  onOpenWeightHistory,
}: {
  animal: AnimalRecord
  checkupType: StandardizedCheckupType
  onOpenWeightHistory: () => void
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false)

  return (
    <>
      {/* Animal Profile Card */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-4 flex items-center gap-3.5">
        <AnimalPhoto
          src={animal.image}
          name={animal.name}
          className="w-[84px] h-[74px] rounded-xl border border-stone-200/80"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-sora text-base sm:text-[17px] font-extrabold text-stone-900 truncate">
            {animal.id} {animal.name}
          </p>
          <p className="text-xs text-stone-600 flex items-center gap-1.5 min-w-0">
            <Dna className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <span className="truncate">{animal.species}</span>
          </p>
          <p className="text-xs text-stone-600 flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <span className="truncate">
              {animal.enclosureId ? `Enclosure ${animal.enclosureId}` : 'Unassigned Enclosure'}
            </span>
          </p>
          <div className="pt-0.5">
            <ModalCheckupTypeBadge checkupType={checkupType} />
          </div>
        </div>
      </div>

      {/* Animal Information Card (Read-Only, collapsible on mobile, always open on desktop) */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] px-4 py-3 sm:p-4">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          className="w-full flex items-center justify-between gap-2 lg:cursor-default"
        >
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#116B34] shrink-0" />
            <span className="font-sora text-sm sm:text-[15px] font-bold text-stone-900">
              Animal Information
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-stone-500 lg:hidden transition-transform duration-150 ${
              mobileExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div
          className={`mt-2.5 pt-1 border-t border-stone-100 divide-y divide-stone-100 text-xs sm:text-[13px] ${
            mobileExpanded ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="grid grid-cols-[112px_1fr] items-stretch">
            <span className="font-bold text-stone-900 py-2 pr-2.5 border-r border-stone-100 flex items-center">
              Age
            </span>
            <span className="text-stone-800 py-2 pl-3 flex items-center">
              {animal.age || 'Adult'}
            </span>
          </div>

          <div className="grid grid-cols-[112px_1fr] items-stretch">
            <span className="font-bold text-stone-900 py-2 pr-2.5 border-r border-stone-100 flex items-center">
              Sex
            </span>
            <span className="text-stone-800 py-2 pl-3 flex items-center">
              {animal.gender}
            </span>
          </div>

          <div className="grid grid-cols-[112px_1fr] items-stretch">
            <span className="font-bold text-stone-900 py-2 pr-2.5 border-r border-stone-100 flex items-center">
              Current Weight
            </span>
            <div className="py-2 pl-3 flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <span className="font-bold text-stone-900 tabular-nums whitespace-nowrap">
                  {animal.currentWeightKg !== undefined
                    ? `${animal.currentWeightKg} kg`
                    : 'Not recorded'}
                </span>
                {animal.weightRecordedAt && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium whitespace-nowrap">
                    As of {formatDisplayDate(animal.weightRecordedAt)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenWeightHistory}
                aria-label="View read-only weight history"
                title="View weight history"
                className="p-1 rounded-lg text-stone-600 hover:text-[#116B34] hover:bg-emerald-50 shrink-0 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-[112px_1fr] items-stretch">
            <span className="font-bold text-stone-900 py-2 pr-2.5 border-r border-stone-100 flex items-center">
              Species
            </span>
            <span className="text-stone-800 py-2 pl-3 flex items-center truncate">
              {animal.species}
            </span>
          </div>

          <div className="grid grid-cols-[112px_1fr] items-stretch">
            <span className="font-bold text-stone-900 pt-2 pb-1 pr-2.5 border-r border-stone-100 flex items-center">
              Enclosure
            </span>
            <span className="text-stone-800 pt-2 pb-1 pl-3 flex items-center">
              {animal.enclosureId || 'Unassigned'}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

function SearchableSelectCombobox({
  id,
  value,
  options,
  placeholder,
  hasError,
  onChange,
}: {
  id: string
  value: string
  options: string[]
  placeholder: string
  hasError?: boolean
  onChange: (nextValue: string) => void
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const trimmedQuery = value.trim().toLowerCase()
  const filteredOptions = trimmedQuery
    ? options.filter((opt) => opt.toLowerCase().includes(trimmedQuery))
    : options
  const visibleOptions = filteredOptions.length > 0 ? filteredOptions : options

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center rounded-xl border bg-white transition-colors ${
          hasError
            ? 'border-rose-400 focus-within:border-rose-500'
            : 'border-stone-200 focus-within:border-[#116B34]'
        }`}
      >
        <input
          id={id}
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value)
            if (!open) setOpen(true)
          }}
          placeholder={placeholder}
          aria-expanded={open}
          aria-autocomplete="list"
          className="w-full px-3.5 py-2.5 rounded-l-xl bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={`Toggle ${placeholder}`}
          className="px-3 py-2.5 text-stone-500 hover:text-stone-800 shrink-0 rounded-r-xl transition-colors"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-lg py-1"
        >
          {visibleOptions.map((opt) => {
            const isSelected = value === opt
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt)
                  setOpen(false)
                }}
                className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#EFF7F0] text-[#116B34] font-semibold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>{opt}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SelectWithOthers({
  id,
  value,
  options,
  placeholder,
  hasError,
  selectClassName,
  onChange,
}: {
  id: string
  value: string
  options: string[]
  placeholder: string
  hasError?: boolean
  selectClassName?: string
  onChange: (nextValue: string) => void
}) {
  const isOtherSelected = value === 'Others' || (value.trim() !== '' && !options.includes(value))
  const selectValue = options.includes(value) ? value : isOtherSelected ? 'Others' : ''

  return (
    <div className="space-y-1.5">
      <select
        id={id}
        value={selectValue}
        onChange={(e) => onChange(e.target.value)}
        className={
          selectClassName ??
          `w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white text-stone-900 focus:outline-none ${
            hasError
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-stone-200 focus:border-[#116B34]'
          }`
        }
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
        <option value="Others">Others</option>
      </select>

      {isOtherSelected && (
        <input
          type="text"
          value={value === 'Others' ? '' : value}
          onChange={(e) => onChange(e.target.value === '' ? 'Others' : e.target.value)}
          placeholder="Specify other..."
          aria-label={`Specify other for ${placeholder}`}
          className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34]"
        />
      )}
    </div>
  )
}

function DurationRangePicker({
  startDate,
  durationDays,
  hasError,
  onChange,
}: {
  startDate: string
  durationDays: number
  hasError?: boolean
  onChange: (nextStartDate: string, nextDurationDays: number) => void
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const safeDays = Math.max(1, durationDays || 5)
  const endDate = addDaysISO(startDate, safeDays)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-left text-xs sm:text-sm text-stone-900 flex items-center gap-2.5 transition-colors ${
          hasError
            ? 'border-rose-400 hover:border-rose-500'
            : 'border-stone-200 hover:border-[#116B34]'
        }`}
      >
        <Calendar className="w-4 h-4 text-stone-500 shrink-0" />
        <span className="truncate font-medium tabular-nums">
          {formatDisplayDate(startDate)} – {formatDisplayDate(endDate)} ({safeDays}{' '}
          {safeDays === 1 ? 'day' : 'days'})
        </span>
      </button>

      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1.5 rounded-xl border border-stone-200 bg-white shadow-lg p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="treatment-start-date"
                className="block text-[11px] font-bold text-stone-700 mb-1"
              >
                Start Date
              </label>
              <input
                id="treatment-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  if (e.target.value) {
                    onChange(e.target.value, safeDays)
                  }
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-[#116B34]"
              />
            </div>
            <div>
              <label
                htmlFor="treatment-duration-days"
                className="block text-[11px] font-bold text-stone-700 mb-1"
              >
                Days
              </label>
              <input
                id="treatment-duration-days"
                type="number"
                min={1}
                max={90}
                value={safeDays}
                onChange={(e) => {
                  const parsed = Math.max(1, Math.min(90, Number(e.target.value) || 1))
                  onChange(startDate, parsed)
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 tabular-nums focus:outline-none focus:border-[#116B34]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-[#116B34] text-white text-xs font-semibold hover:bg-[#0D572A]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface SteppedDraftState {
  step: 1 | 2 | 3
  weightKg: string
  temperatureC: string
  heartRateBpm: string
  respiratoryRateBpm: string
  generalAppearance: string
  bodyCondition: string
  skinCoatFeathers: string
  respiratory: string
  integumentOthers: string
  overallAssessment: OverallAssessmentOption | ''
  diagnosis: string
  findingsSummary: string
  additionalRemarks: string
  treatmentName: string
  medicationName: string
  dosage: string
  frequency: string
  treatmentStartDate: string
  treatmentDurationDays: number
  instructionsForKeeper: string
  updatedAt: string
}

export default function NewExaminationModal(props: NewExaminationModalProps) {
  if (!props.isOpen) return null

  if (props.steppedWorkflow) {
    return (
      <SteppedExaminationDialog
        key={`stepped-${props.existingExamination?.id ?? 'new'}-${props.initialAnimalId ?? 'default'}-${props.initialCaseId ?? 'none'}-${props.followUpIdToComplete ?? 'nofu'}`}
        initialAnimalId={props.initialAnimalId}
        initialCaseId={props.initialCaseId}
        existingExamination={props.existingExamination}
        followUpIdToComplete={props.followUpIdToComplete}
        requestedBy={props.requestedBy}
        checkupReason={props.checkupReason}
        linkedObservation={props.linkedObservation}
        onClose={props.onClose}
        onCreated={props.onCreated}
      />
    )
  }

  return (
    <NewExaminationDialog
      key={`${props.existingExamination?.id ?? 'new'}-${props.initialAnimalId ?? 'default'}-${props.initialCaseId ?? 'none'}-${props.followUpIdToComplete ?? 'nofu'}`}
      initialAnimalId={props.initialAnimalId}
      initialCaseId={props.initialCaseId}
      existingExamination={props.existingExamination}
      followUpIdToComplete={props.followUpIdToComplete}
      onClose={props.onClose}
      onCreated={props.onCreated}
    />
  )
}

function SteppedExaminationDialog({
  initialAnimalId,
  initialCaseId,
  existingExamination,
  followUpIdToComplete,
  requestedBy,
  checkupReason,
  linkedObservation,
  onClose,
  onCreated,
}: Omit<NewExaminationModalProps, 'isOpen' | 'steppedWorkflow'>) {
  const navigate = useNavigate()
  const { data, todayISO, completeSteppedExamination, requestFollowUp } = useVetData()

  const resolvedAnimalId =
    existingExamination?.animalId || initialAnimalId || data?.animals.find((a) => !a.archived)?.id || ''

  const animal = useMemo(
    () => data?.animals.find((a) => a.id === resolvedAnimalId),
    [data, resolvedAnimalId],
  )

  const resolvedCaseId = existingExamination?.caseId || initialCaseId || null
  const linkedCase: MedicalCase | undefined = useMemo(() => {
    if (!data || !resolvedCaseId) return undefined
    return data.medicalCases.find((c) => c.id === resolvedCaseId)
  }, [data, resolvedCaseId])

  const standardizedType: StandardizedCheckupType = useMemo(() => {
    if (existingExamination) {
      return standardizeCheckupType(existingExamination, data?.examinations ?? [])
    }
    if (followUpIdToComplete || resolvedCaseId) {
      return 'Follow-up Checkup'
    }
    return 'Routine Checkup'
  }, [existingExamination, data, followUpIdToComplete, resolvedCaseId])

  const draftKey = useMemo(
    () =>
      `feronia:exam-draft:${existingExamination?.id || followUpIdToComplete || resolvedAnimalId || 'default'}`,
    [existingExamination?.id, followUpIdToComplete, resolvedAnimalId],
  )

  const initialDraft = useMemo((): SteppedDraftState => {
    try {
      const raw = window.localStorage.getItem(draftKey)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SteppedDraftState>
        return {
          step: parsed.step === 2 || parsed.step === 3 ? parsed.step : 1,
          weightKg:
            typeof parsed.weightKg === 'string'
              ? parsed.weightKg
              : existingExamination?.measurements?.weightKg !== undefined
                ? String(existingExamination.measurements.weightKg)
                : '',
          temperatureC:
            parsed.temperatureC ?? existingExamination?.measurements?.temperatureC ?? '',
          heartRateBpm:
            parsed.heartRateBpm ?? existingExamination?.measurements?.heartRateBpm ?? '',
          respiratoryRateBpm:
            parsed.respiratoryRateBpm ??
            existingExamination?.measurements?.respiratoryRateBpm ??
            '',
          generalAppearance:
            parsed.generalAppearance ??
            existingExamination?.physicalFindings?.generalAppearance ??
            '',
          bodyCondition:
            parsed.bodyCondition ?? existingExamination?.physicalFindings?.bodyCondition ?? '',
          skinCoatFeathers:
            parsed.skinCoatFeathers ??
            existingExamination?.physicalFindings?.skinCoatFeathers ??
            '',
          respiratory:
            parsed.respiratory ?? existingExamination?.physicalFindings?.respiratory ?? '',
          integumentOthers:
            parsed.integumentOthers ??
            existingExamination?.physicalFindings?.integumentOthers ??
            '',
          overallAssessment:
            parsed.overallAssessment ??
            existingExamination?.assessment?.overallAssessment ??
            '',
          diagnosis: parsed.diagnosis ?? existingExamination?.assessment?.diagnosis ?? '',
          findingsSummary:
            parsed.findingsSummary ?? existingExamination?.assessment?.findingsSummary ?? '',
          additionalRemarks:
            parsed.additionalRemarks ??
            (parsed.findingsSummary && !existingExamination ? parsed.findingsSummary : undefined) ??
            existingExamination?.assessment?.additionalRemarks ??
            '',
          treatmentName:
            parsed.treatmentName ??
            existingExamination?.assessment?.treatmentPlan?.treatmentName ??
            '',
          medicationName:
            parsed.medicationName ??
            existingExamination?.assessment?.treatmentPlan?.medicationName ??
            '',
          dosage:
            parsed.dosage ??
            existingExamination?.assessment?.treatmentPlan?.dosage ??
            '',
          frequency:
            parsed.frequency ??
            existingExamination?.assessment?.treatmentPlan?.frequency ??
            '',
          treatmentStartDate:
            parsed.treatmentStartDate ??
            existingExamination?.assessment?.treatmentPlan?.startDate ??
            todayISO,
          treatmentDurationDays:
            typeof parsed.treatmentDurationDays === 'number' && parsed.treatmentDurationDays >= 1
              ? parsed.treatmentDurationDays
              : existingExamination?.assessment?.treatmentPlan?.durationDays ?? 5,
          instructionsForKeeper:
            parsed.instructionsForKeeper ??
            existingExamination?.assessment?.treatmentPlan?.instructionsForKeeper ??
            '',
          updatedAt: parsed.updatedAt ?? '',
        }
      }
    } catch {
      // Ignore invalid draft storage
    }

    return {
      step: 1,
      weightKg:
        existingExamination?.measurements?.weightKg !== undefined
          ? String(existingExamination.measurements.weightKg)
          : '',
      temperatureC: existingExamination?.measurements?.temperatureC ?? '',
      heartRateBpm: existingExamination?.measurements?.heartRateBpm ?? '',
      respiratoryRateBpm: existingExamination?.measurements?.respiratoryRateBpm ?? '',
      generalAppearance: existingExamination?.physicalFindings?.generalAppearance ?? '',
      bodyCondition: existingExamination?.physicalFindings?.bodyCondition ?? '',
      skinCoatFeathers: existingExamination?.physicalFindings?.skinCoatFeathers ?? '',
      respiratory: existingExamination?.physicalFindings?.respiratory ?? '',
      integumentOthers: existingExamination?.physicalFindings?.integumentOthers ?? '',
      overallAssessment: existingExamination?.assessment?.overallAssessment ?? '',
      diagnosis: existingExamination?.assessment?.diagnosis ?? '',
      findingsSummary: existingExamination?.assessment?.findingsSummary ?? '',
      additionalRemarks: existingExamination?.assessment?.additionalRemarks ?? '',
      treatmentName: existingExamination?.assessment?.treatmentPlan?.treatmentName ?? '',
      medicationName: existingExamination?.assessment?.treatmentPlan?.medicationName ?? '',
      dosage: existingExamination?.assessment?.treatmentPlan?.dosage ?? '',
      frequency: existingExamination?.assessment?.treatmentPlan?.frequency ?? '',
      treatmentStartDate:
        existingExamination?.assessment?.treatmentPlan?.startDate ?? todayISO,
      treatmentDurationDays:
        existingExamination?.assessment?.treatmentPlan?.durationDays ?? 5,
      instructionsForKeeper:
        existingExamination?.assessment?.treatmentPlan?.instructionsForKeeper ?? '',
      updatedAt: '',
    }
  }, [draftKey, existingExamination, todayISO])

  const [step, setStep] = useState<1 | 2 | 3>(initialDraft.step)
  const [weightKg, setWeightKg] = useState(initialDraft.weightKg)
  const [temperatureC, setTemperatureC] = useState(initialDraft.temperatureC)
  const [heartRateBpm, setHeartRateBpm] = useState(initialDraft.heartRateBpm)
  const [respiratoryRateBpm, setRespiratoryRateBpm] = useState(
    initialDraft.respiratoryRateBpm,
  )
  const [generalAppearance, setGeneralAppearance] = useState(
    initialDraft.generalAppearance,
  )
  const [bodyCondition, setBodyCondition] = useState(initialDraft.bodyCondition)
  const [skinCoatFeathers, setSkinCoatFeathers] = useState(initialDraft.skinCoatFeathers)
  const [respiratory, setRespiratory] = useState(initialDraft.respiratory)
  const [integumentOthers, setIntegumentOthers] = useState(initialDraft.integumentOthers)

  const [overallAssessment, setOverallAssessment] = useState<
    OverallAssessmentOption | ''
  >(initialDraft.overallAssessment)
  const [diagnosis, setDiagnosis] = useState(initialDraft.diagnosis)
  const findingsSummary = initialDraft.findingsSummary
  const [additionalRemarks, setAdditionalRemarks] = useState(
    initialDraft.additionalRemarks,
  )

  const [treatmentName, setTreatmentName] = useState(initialDraft.treatmentName)
  const [medicationName, setMedicationName] = useState(initialDraft.medicationName)
  const [dosage, setDosage] = useState(initialDraft.dosage)
  const [frequency, setFrequency] = useState(initialDraft.frequency)
  const [treatmentStartDate, setTreatmentStartDate] = useState(
    initialDraft.treatmentStartDate,
  )
  const [treatmentDurationDays, setTreatmentDurationDays] = useState(
    initialDraft.treatmentDurationDays,
  )
  const [instructionsForKeeper, setInstructionsForKeeper] = useState(
    initialDraft.instructionsForKeeper,
  )
  const [mobileTreatmentExpanded, setMobileTreatmentExpanded] = useState(true)

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [weightHistoryOpen, setWeightHistoryOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [savedOutcome, setSavedOutcome] = useState<{
    examinationId: string
    medicalCaseId: string
    overallAssessment: OverallAssessmentOption
  } | null>(null)
  const [followUpFormOpen, setFollowUpFormOpen] = useState(false)
  const [followUpReason, setFollowUpReason] = useState('')
  const [followUpTimeframe, setFollowUpTimeframe] = useState('In 1 week')
  const [followUpCustomTimeframe, setFollowUpCustomTimeframe] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false)
  const [followUpError, setFollowUpError] = useState<string | null>(null)
  const [followUpSubmitted, setFollowUpSubmitted] = useState<{
    id: string
    reason: string
    recommendedTimeframe: string
  } | null>(null)

  const submissionIdRef = useRef<string | null>(null)

  // Automatically save entered information as a draft while filling out the examination
  useEffect(() => {
    if (savedOutcome) return
    const payload: SteppedDraftState = {
      step,
      weightKg,
      temperatureC,
      heartRateBpm,
      respiratoryRateBpm,
      generalAppearance,
      bodyCondition,
      skinCoatFeathers,
      respiratory,
      integumentOthers,
      overallAssessment,
      diagnosis,
      findingsSummary,
      additionalRemarks,
      treatmentName,
      medicationName,
      dosage,
      frequency,
      treatmentStartDate,
      treatmentDurationDays,
      instructionsForKeeper,
      updatedAt: new Date().toISOString(),
    }
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
    const timer = window.setTimeout(() => {
      void syncExaminationDraft(draftKey, payload).catch(() => {})
    }, 500)
    return () => window.clearTimeout(timer)
  }, [
    draftKey,
    savedOutcome,
    step,
    weightKg,
    temperatureC,
    heartRateBpm,
    respiratoryRateBpm,
    generalAppearance,
    bodyCondition,
    skinCoatFeathers,
    respiratory,
    integumentOthers,
    overallAssessment,
    diagnosis,
    findingsSummary,
    additionalRemarks,
    treatmentName,
    medicationName,
    dosage,
    frequency,
    treatmentStartDate,
    treatmentDurationDays,
    instructionsForKeeper,
  ])

  if (!data || !animal) return null

  const speciesHints = getSpeciesVitalHints(animal)
  const findingsOptions = getFindingsOptions(speciesHints.category, standardizedType)

  const scheduleText = existingExamination
    ? `${formatDisplayDate(existingExamination.scheduledDate)} • ${existingExamination.scheduledTime}`
    : `${formatDisplayDate(todayISO)} • 09:00 AM`

  const effectiveRequestedBy =
    requestedBy || existingExamination?.requestedBy || 'Admin'

  const effectiveReason =
    checkupReason ||
    existingExamination?.reason ||
    linkedCase?.reportedConcern ||
    existingExamination?.clinicalNotes ||
    `${standardizedType} for ${animal.name}`

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {}
    const parsedWeight = Number(weightKg)
    if (!weightKg.trim() || !Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      errors.weightKg = 'Enter a valid current weight in kg.'
    }
    if (!generalAppearance.trim()) {
      errors.generalAppearance = 'Select General Appearance finding.'
    }
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const diagnosisSuggestions = getDiagnosisSuggestions(speciesHints.category)

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {}
    if (!diagnosis.trim()) {
      errors.diagnosis = 'Select or enter a diagnosis.'
    }
    if (!overallAssessment) {
      errors.overallAssessment = 'Select an Overall Assessment.'
    }
    if (overallAssessment === 'Requires Treatment') {
      if (!treatmentName.trim()) {
        errors.treatmentName = 'Select a treatment name.'
      }
      if (!medicationName.trim()) {
        errors.medicationName = 'Select or enter medication / procedure.'
      }
      if (!dosage.trim()) {
        errors.dosage = 'Enter dosage.'
      }
      if (!frequency.trim()) {
        errors.frequency = 'Select frequency.'
      }
      if (!treatmentStartDate || treatmentDurationDays < 1) {
        errors.treatmentDuration = 'Select treatment duration.'
      }
      if (!instructionsForKeeper.trim()) {
        errors.instructionsForKeeper = 'Enter instructions for keeper.'
      }
      if (Object.keys(errors).length > 0) {
        setMobileTreatmentExpanded(true)
      }
    }
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const buildGeneratedSummary = (): string => {
    const parts: string[] = []
    if (generalAppearance) parts.push(`General appearance: ${generalAppearance}.`)
    if (bodyCondition) parts.push(`Body condition: ${bodyCondition}.`)
    if (skinCoatFeathers) parts.push(`Integument/coat/plumage: ${skinCoatFeathers}.`)
    if (respiratory) parts.push(`Respiratory: ${respiratory}.`)
    if (integumentOthers.trim()) parts.push(`Additional notes: ${integumentOthers.trim()}.`)
    return parts.join(' ')
  }

  const handleGoToStep = (targetStep: 1 | 2 | 3) => {
    if (savedOutcome || isSubmitting) return
    if (targetStep === step) return
    if (targetStep < step) {
      setValidationErrors({})
      setStep(targetStep)
      return
    }
    if (step === 1) {
      if (!validateStep1()) return
      if (targetStep === 2) {
        setStep(2)
        return
      }
      if (targetStep === 3) {
        if (!validateStep2()) {
          setStep(2)
          return
        }
        setStep(3)
        return
      }
    }
    if (step === 2 && targetStep === 3) {
      if (!validateStep2()) return
      setStep(3)
    }
  }

  const treatmentEndDate = addDaysISO(treatmentStartDate, Math.max(1, treatmentDurationDays))

  const handleSaveExamination = async () => {
    if (isSubmitting || savedOutcome) return
    if (!validateStep1()) {
      setStep(1)
      return
    }
    if (!validateStep2() || !overallAssessment) {
      setStep(2)
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    if (!submissionIdRef.current) {
      submissionIdRef.current = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }

    const trimmedRemarks = additionalRemarks.trim()
    const effectiveFindingsSummary =
      trimmedRemarks || buildGeneratedSummary() || `${overallAssessment} (${standardizedType})`

    try {
      const result = await completeSteppedExamination({
        submissionId: submissionIdRef.current,
        existingExaminationId: existingExamination?.id ?? null,
        animalId: animal.id,
        caseId: resolvedCaseId,
        followUpIdToComplete: followUpIdToComplete ?? null,
        examType: standardizedType,
        scheduledDate: existingExamination?.scheduledDate || todayISO,
        scheduledTime: existingExamination?.scheduledTime || '09:00 AM',
        requestedBy: effectiveRequestedBy,
        reason: effectiveReason,
        measurements: {
          weightKg: Number(weightKg),
          temperatureC: temperatureC.trim() || undefined,
          heartRateBpm: heartRateBpm.trim() || undefined,
          respiratoryRateBpm: respiratoryRateBpm.trim() || undefined,
        },
        physicalFindings: {
          generalAppearance,
          bodyCondition: bodyCondition || undefined,
          skinCoatFeathers: skinCoatFeathers || undefined,
          respiratory: respiratory || undefined,
          integumentOthers: integumentOthers.trim() || undefined,
        },
        assessment: {
          overallAssessment,
          diagnosis: diagnosis.trim() || undefined,
          findingsSummary: effectiveFindingsSummary,
          additionalRemarks: trimmedRemarks || undefined,
          treatmentPlan:
            overallAssessment === 'Requires Treatment'
              ? {
                  treatmentName: treatmentName.trim(),
                  medicationName: medicationName.trim(),
                  dosage: dosage.trim(),
                  frequency: frequency.trim(),
                  startDate: treatmentStartDate,
                  endDate: treatmentEndDate,
                  durationDays: Math.max(1, treatmentDurationDays),
                  instructionsForKeeper: instructionsForKeeper.trim(),
                }
              : undefined,
        },
      })

      if (!result.ok || !result.examinationId || !result.medicalCaseId) {
        setSubmitError(result.error || 'Unable to save examination. Please try again.')
        return
      }

      try {
        window.localStorage.removeItem(draftKey)
      } catch {
        // Ignore storage error
      }
      void clearRemoteExaminationDraft(draftKey).catch(() => {})

      if (onCreated) {
        onCreated(result.examinationId)
      }

      setSavedOutcome({
        examinationId: result.examinationId,
        medicalCaseId: result.medicalCaseId,
        overallAssessment,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const steps: Array<{ num: 1 | 2 | 3; label: string; shortLabel: string }> = [
    { num: 1, label: 'Physical Examination', shortLabel: 'Physical Examination' },
    { num: 2, label: 'Assessment & Treatment', shortLabel: 'Assessment & Treatment' },
    { num: 3, label: 'Review & Save', shortLabel: 'Review & Save' },
  ]

  const assessmentOptions: Array<{
    value: OverallAssessmentOption
    title: string
  }> = [
    { value: 'Healthy', title: 'Healthy' },
    { value: 'Needs Monitoring', title: 'Needs Monitoring' },
    { value: 'Requires Treatment', title: 'Requires Treatment' },
    { value: 'Requires Further Examination', title: 'Requires Further Examination' },
  ]

  const animalWeightHistory = animal.weightHistory ?? []

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Start Examination"
      className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-3 lg:p-5 overflow-hidden"
    >
      <div className="relative w-full h-full sm:h-[94vh] max-w-[1340px] bg-white sm:rounded-2xl lg:rounded-3xl border border-stone-200/90 shadow-2xl flex flex-col overflow-hidden">
        {/* 1. MODAL HEADER (NO BACK BUTTON) */}
        <header className="px-4 sm:px-6 pt-4 pb-3.5 border-b border-stone-100 bg-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#EFF7F0] border border-emerald-200/60 text-[#116B34] flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-sora text-lg sm:text-[22px] font-extrabold tracking-tight text-stone-900">
                  Start Examination
                </h2>
                <ModalCheckupTypeBadge checkupType={standardizedType} />
              </div>
              <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                Record the clinical findings, diagnosis, assessment, and treatment plan (if needed).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close examination modal"
            className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* 2. EXAMINATION PROGRESS STEPPER */}
        {!savedOutcome && (
          <div className="px-4 sm:px-8 py-3.5 border-b border-stone-100 bg-white shrink-0">
            <div className="max-w-4xl mx-auto">
              <div className="relative grid grid-cols-3 items-start">
                <div
                  aria-hidden="true"
                  className="absolute top-4 left-[16.6667%] w-[33.3333%] h-[2px] bg-stone-200 overflow-hidden"
                >
                  <div
                    className={`h-full bg-[#116B34] transition-all duration-200 ${
                      step >= 2 ? 'w-full' : 'w-1/2'
                    }`}
                  />
                </div>

                <div
                  aria-hidden="true"
                  className="absolute top-4 left-[50%] w-[33.3333%] h-[2px] bg-stone-200 overflow-hidden"
                >
                  <div
                    className={`h-full bg-[#116B34] transition-all duration-200 ${
                      step === 3 ? 'w-full' : step === 2 ? 'w-1/2' : 'w-0'
                    }`}
                  />
                </div>

                {steps.map((item) => {
                  const isCurrent = step === item.num
                  const isCompleted = step > item.num
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => handleGoToStep(item.num)}
                      className="relative z-10 flex flex-col items-center gap-1.5 group focus:outline-none"
                    >
                      <span
                        className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center transition-colors border-2 ${
                          isCurrent || isCompleted
                            ? 'bg-[#116B34] border-[#116B34] text-white shadow-xs'
                            : 'bg-stone-100 border-stone-200 text-stone-500 group-hover:border-stone-300'
                        }`}
                      >
                        {isCompleted ? <Check className="w-4 h-4" /> : item.num}
                      </span>
                      <span
                        className={`text-[11px] sm:text-xs font-semibold text-center leading-tight px-1 ${
                          isCurrent || isCompleted ? 'text-[#116B34]' : 'text-stone-600'
                        }`}
                      >
                        <span className="sm:hidden">{item.shortLabel}</span>
                        <span className="hidden sm:inline">{item.label}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. SCROLLABLE WORKFLOW BODY WITH SEPARATE WHITE CARD CONTAINERS */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-[#F7F9F7] px-4 sm:px-6 py-4 sm:py-5">
          {savedOutcome ? (
            /* SUCCESS CONFIRMATION VIEW */
            <div className="max-w-2xl mx-auto my-4 sm:my-8 bg-white rounded-2xl border border-emerald-200/80 shadow-sm p-6 sm:p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-[#116B34] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-sora text-xl font-extrabold text-stone-900">
                  Examination Saved &amp; Medical Record Updated
                </h3>
                <p className="text-sm text-stone-600">
                  Clinical findings for{' '}
                  <span className="font-semibold text-stone-900">
                    {animal.id} {animal.name}
                  </span>{' '}
                  have been recorded and linked to the medical record.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left bg-[#F8FAF8] rounded-2xl border border-stone-200/80 p-4 text-xs">
                <div>
                  <span className="text-stone-500 block">Examination ID</span>
                  <span className="font-mono font-bold text-stone-900 mt-0.5 block">
                    {savedOutcome.examinationId}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block">Linked Medical Record</span>
                  <span className="font-mono font-bold text-[#116B34] mt-0.5 block">
                    {savedOutcome.medicalCaseId}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block">Overall Assessment</span>
                  <span className="font-semibold text-stone-900 mt-0.5 block">
                    {savedOutcome.overallAssessment}
                  </span>
                </div>
              </div>

              {savedOutcome.overallAssessment === 'Requires Treatment' && (
                <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/80 p-3.5 text-left flex items-start gap-2.5 text-xs text-stone-800">
                  <Pill className="w-4 h-4 text-[#116B34] shrink-0 mt-0.5" />
                  <span>
                    Treatment plans and medications are managed in the{' '}
                    <span className="font-semibold">Treatments</span> module.
                  </span>
                </div>
              )}

              {followUpSubmitted ? (
                <div className="rounded-2xl bg-[#EFF7F0] border border-emerald-200/80 p-4 text-left space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#116B34] shrink-0" />
                    <p className="font-sora text-sm font-bold text-stone-900">
                      Follow-up Request Sent to Admin
                    </p>
                  </div>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    <span className="font-semibold">{followUpSubmitted.reason}</span> · Recommended
                    timeframe:{' '}
                    <span className="font-semibold">{followUpSubmitted.recommendedTimeframe}</span>.
                    Once the Admin confirms the date and time, it will appear in your Follow-ups
                    tab.
                  </p>
                </div>
              ) : followUpFormOpen ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const resolvedTimeframe =
                      followUpTimeframe === 'Others'
                        ? followUpCustomTimeframe.trim()
                        : followUpTimeframe
                    if (!followUpReason.trim() || !resolvedTimeframe) {
                      setFollowUpError(
                        'Please specify both a follow-up reason and recommended timeframe.',
                      )
                      return
                    }
                    setFollowUpSubmitting(true)
                    setFollowUpError(null)
                    try {
                      const res = await requestFollowUp({
                        animalId: animal.id,
                        caseId: savedOutcome.medicalCaseId,
                        examinationId: savedOutcome.examinationId,
                        reason: followUpReason.trim(),
                        recommendedTimeframe: resolvedTimeframe,
                        notes: followUpNotes.trim() || undefined,
                      })
                      if (!res.ok || !res.request) {
                        setFollowUpError(res.error || 'Unable to submit follow-up request.')
                        return
                      }
                      setFollowUpSubmitted({
                        id: res.request.id,
                        reason: res.request.reason,
                        recommendedTimeframe: res.request.recommendedTimeframe,
                      })
                      setFollowUpFormOpen(false)
                    } finally {
                      setFollowUpSubmitting(false)
                    }
                  }}
                  className="rounded-2xl border border-stone-200/90 bg-[#F8FAF8] p-4 text-left space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-[#116B34]" />
                      <h4 className="font-sora text-sm font-bold text-stone-900">
                        Request Follow-up Examination
                      </h4>
                    </div>
                    <span className="text-[11px] font-medium text-stone-500">
                      Scheduled by Admin
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="post-exam-followup-reason"
                      className="block text-xs font-semibold text-stone-700 mb-1"
                    >
                      Follow-up Reason
                    </label>
                    <input
                      id="post-exam-followup-reason"
                      type="text"
                      value={followUpReason}
                      onChange={(e) => setFollowUpReason(e.target.value)}
                      placeholder="e.g., Reassess healing progress and appetite"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="post-exam-followup-timeframe"
                        className="block text-xs font-semibold text-stone-700 mb-1"
                      >
                        Recommended Timeframe
                      </label>
                      <select
                        id="post-exam-followup-timeframe"
                        value={followUpTimeframe}
                        onChange={(e) => setFollowUpTimeframe(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
                      >
                        <option value="In 3 days">In 3 days</option>
                        <option value="In 1 week">In 1 week</option>
                        <option value="In 2 weeks">In 2 weeks</option>
                        <option value="In 1 month">In 1 month</option>
                        <option value="Others">Others</option>
                      </select>
                    </div>

                    {followUpTimeframe === 'Others' && (
                      <div>
                        <label
                          htmlFor="post-exam-followup-custom-timeframe"
                          className="block text-xs font-semibold text-stone-700 mb-1"
                        >
                          Specify Timeframe
                        </label>
                        <input
                          id="post-exam-followup-custom-timeframe"
                          type="text"
                          value={followUpCustomTimeframe}
                          onChange={(e) => setFollowUpCustomTimeframe(e.target.value)}
                          placeholder="e.g., In 5 days / Next Monday"
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="post-exam-followup-notes"
                      className="block text-xs font-semibold text-stone-700 mb-1"
                    >
                      Additional Notes for Admin (Optional)
                    </label>
                    <textarea
                      id="post-exam-followup-notes"
                      rows={2}
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="Preferred time window or handling instructions..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#116B34]"
                    />
                  </div>

                  {followUpError && (
                    <p className="text-xs font-medium text-rose-600">{followUpError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFollowUpFormOpen(false)
                        setFollowUpError(null)
                      }}
                      className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={followUpSubmitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 text-white text-xs font-semibold"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {followUpSubmitting ? 'Submitting...' : 'Submit Follow-up Request'}
                      </span>
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
                {savedOutcome.overallAssessment === 'Requires Treatment' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      navigate('/vet/treatments')
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm font-semibold shadow-xs transition-colors"
                  >
                    <Pill className="w-4 h-4" />
                    <span>Proceed to Treatments</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {!followUpFormOpen && !followUpSubmitted && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!followUpReason.trim()) {
                        setFollowUpReason(
                          diagnosis.trim()
                            ? `Follow-up reassessment — ${diagnosis.trim()}`
                            : `${standardizedType} follow-up reassessment`,
                        )
                      }
                      setFollowUpFormOpen(true)
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-[#116B34]/45 text-[#116B34] hover:bg-emerald-50/70 text-sm font-semibold transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Request Follow-up</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    savedOutcome.overallAssessment === 'Requires Treatment'
                      ? 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                      : 'bg-[#116B34] hover:bg-[#0D572A] text-white shadow-xs'
                  }`}
                >
                  <span>Return to Clinical Tasks</span>
                </button>
              </div>
            </div>
          ) : (
            /* UNIFIED TWO-COLUMN TOP-ALIGNED LAYOUT ACROSS PHYSICAL EXAMINATION, ASSESSMENT, AND REVIEW & SAVE */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
              {/* LEFT COLUMN: TOP-ALIGNED ANIMAL PROFILE & ANIMAL INFORMATION */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                <ExaminationAnimalSidebar
                  animal={animal}
                  checkupType={standardizedType}
                  onOpenWeightHistory={() => setWeightHistoryOpen(true)}
                />
              </div>

              {/* RIGHT COLUMN */}
              <div className="lg:col-span-8 flex flex-col">
                {step === 1 ? (
                  <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 space-y-5 flex-1">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                        <ClipboardList className="w-5 h-5" />
                      </span>
                      <h3 className="font-sora text-base sm:text-[19px] font-extrabold text-stone-900">
                        Physical Examination
                      </h3>
                    </div>

                    {/* A. Measurements (as applicable) */}
                    <div className="space-y-3.5">
                      <div className="bg-[#EFF7F0] rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-sora text-xs sm:text-sm font-bold text-stone-900">
                          A. Measurements (as applicable)
                        </h4>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-emerald-200/70 text-[11px] font-semibold text-[#116B34]">
                          <Feather className="w-3 h-3 shrink-0" />
                          <span>{animal.speciesType}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 xl:divide-x xl:divide-stone-100">
                        {/* Weight (kg) * */}
                        <div className="flex items-center gap-2.5 xl:pr-3">
                          <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                            <Scale className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <label
                              htmlFor="exam-weight-kg"
                              className="block text-xs font-bold text-stone-800 mb-1"
                            >
                              Weight (kg) <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="exam-weight-kg"
                              type="number"
                              step="0.01"
                              min="0"
                              value={weightKg}
                              onChange={(e) => {
                                setWeightKg(e.target.value)
                                if (validationErrors.weightKg) {
                                  setValidationErrors((prev) => ({ ...prev, weightKg: '' }))
                                }
                              }}
                              placeholder={speciesHints.weightPlaceholder}
                              className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums bg-[#F7F9FB] focus:bg-white focus:outline-none transition-colors ${
                                validationErrors.weightKg
                                  ? 'border-rose-400 focus:border-rose-500'
                                  : 'border-stone-200/90 focus:border-[#116B34]'
                              }`}
                            />
                            {validationErrors.weightKg && (
                              <p className="text-[11px] text-rose-600 mt-1">
                                {validationErrors.weightKg}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Temperature (°C) */}
                        <div className="flex items-center gap-2.5 xl:px-3">
                          <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                            <Thermometer className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <label
                              htmlFor="exam-temp-c"
                              className="block text-xs font-bold text-stone-800 mb-1"
                            >
                              Temperature (°C)
                            </label>
                            <input
                              id="exam-temp-c"
                              type="text"
                              value={temperatureC}
                              onChange={(e) => setTemperatureC(e.target.value)}
                              placeholder={speciesHints.tempPlaceholder}
                              className="w-full px-3 py-2 rounded-xl border border-stone-200/90 bg-[#F7F9FB] focus:bg-white text-sm tabular-nums focus:outline-none focus:border-[#116B34] transition-colors"
                            />
                          </div>
                        </div>

                        {/* Heart Rate (bpm) */}
                        <div className="flex items-center gap-2.5 xl:px-3">
                          <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                            <HeartPulse className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <label
                              htmlFor="exam-heart-rate"
                              className="block text-xs font-bold text-stone-800 mb-1"
                            >
                              Heart Rate (bpm)
                            </label>
                            <input
                              id="exam-heart-rate"
                              type="text"
                              value={heartRateBpm}
                              onChange={(e) => setHeartRateBpm(e.target.value)}
                              placeholder={speciesHints.hrPlaceholder}
                              className="w-full px-3 py-2 rounded-xl border border-stone-200/90 bg-[#F7F9FB] focus:bg-white text-sm tabular-nums focus:outline-none focus:border-[#116B34] transition-colors"
                            />
                          </div>
                        </div>

                        {/* Respiratory Rate (breaths/min) */}
                        <div className="flex items-center gap-2.5 xl:pl-3">
                          <div className="w-9 h-9 rounded-xl bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                            <Wind className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <label
                              htmlFor="exam-resp-rate"
                              className="block text-xs font-bold text-stone-800 mb-1 leading-tight"
                            >
                              Respiratory Rate (breaths/min)
                            </label>
                            <input
                              id="exam-resp-rate"
                              type="text"
                              value={respiratoryRateBpm}
                              onChange={(e) => setRespiratoryRateBpm(e.target.value)}
                              placeholder={speciesHints.rrPlaceholder}
                              className="w-full px-3 py-2 rounded-xl border border-stone-200/90 bg-[#F7F9FB] focus:bg-white text-sm tabular-nums focus:outline-none focus:border-[#116B34] transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-stone-500">{speciesHints.note}</p>
                    </div>

                    {/* B. Physical Findings */}
                    <div className="space-y-3.5 pt-1">
                      <div className="bg-[#EFF7F0] rounded-xl px-4 py-2">
                        <h4 className="font-sora text-xs sm:text-sm font-bold text-stone-900">
                          B. Physical Findings
                        </h4>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-[215px_1fr] gap-1.5 sm:gap-4 items-start sm:items-center">
                          <label
                            htmlFor="finding-general"
                            className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-stone-800"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                              <Eye className="w-4 h-4" />
                            </span>
                            <span>
                              General Appearance <span className="text-rose-500">*</span>
                            </span>
                          </label>
                          <div>
                            <SelectWithOthers
                              id="finding-general"
                              value={generalAppearance}
                              options={findingsOptions.generalAppearance}
                              placeholder="Select finding"
                              hasError={Boolean(validationErrors.generalAppearance)}
                              onChange={(val) => {
                                setGeneralAppearance(val)
                                if (validationErrors.generalAppearance) {
                                  setValidationErrors((prev) => ({
                                    ...prev,
                                    generalAppearance: '',
                                  }))
                                }
                              }}
                            />
                            {validationErrors.generalAppearance && (
                              <p className="text-[11px] text-rose-600 mt-1">
                                {validationErrors.generalAppearance}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[215px_1fr] gap-1.5 sm:gap-4 items-start sm:items-center">
                          <label
                            htmlFor="finding-bcs"
                            className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-stone-800"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                              <Activity className="w-4 h-4" />
                            </span>
                            <span>Body Condition</span>
                          </label>
                          <SelectWithOthers
                            id="finding-bcs"
                            value={bodyCondition}
                            options={findingsOptions.bodyCondition}
                            placeholder="Select finding"
                            onChange={setBodyCondition}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[215px_1fr] gap-1.5 sm:gap-4 items-start sm:items-center">
                          <label
                            htmlFor="finding-skin"
                            className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-stone-800"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                              <Feather className="w-4 h-4" />
                            </span>
                            <span>Skin / Coat / Feathers</span>
                          </label>
                          <SelectWithOthers
                            id="finding-skin"
                            value={skinCoatFeathers}
                            options={findingsOptions.skinCoatFeathers}
                            placeholder="Select finding"
                            onChange={setSkinCoatFeathers}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[215px_1fr] gap-1.5 sm:gap-4 items-start sm:items-center">
                          <label
                            htmlFor="finding-resp"
                            className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-stone-800"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                              <Wind className="w-4 h-4" />
                            </span>
                            <span>Respiratory</span>
                          </label>
                          <SelectWithOthers
                            id="finding-resp"
                            value={respiratory}
                            options={findingsOptions.respiratory}
                            placeholder="Select finding"
                            onChange={setRespiratory}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[215px_1fr] gap-1.5 sm:gap-4 items-start">
                          <label
                            htmlFor="finding-integument"
                            className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-stone-800 sm:pt-2"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                              <Bandage className="w-4 h-4" />
                            </span>
                            <span>Integument / Others</span>
                          </label>
                          <div>
                            <textarea
                              id="finding-integument"
                              rows={3}
                              maxLength={500}
                              value={integumentOthers}
                              onChange={(e) => setIntegumentOthers(e.target.value)}
                              placeholder="e.g., wounds, swellings, abnormalities, etc."
                              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#116B34] resize-none"
                            />
                            <div className="text-right text-[11px] text-stone-400 tabular-nums mt-1">
                              {integumentOthers.length} / 500
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : step === 2 ? (
                  /* STEP 2 – ASSESSMENT & TREATMENT (MATCHING REFERENCE IMAGE) */
                  <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-5 sm:p-6 space-y-5 flex-1">
                    <div className="flex items-center gap-2.5">
                      <ClipboardCheck className="w-5 h-5 text-[#116B34] shrink-0" />
                      <h3 className="font-sora text-lg sm:text-[20px] font-extrabold text-stone-900">
                        Assessment &amp; Treatment
                      </h3>
                    </div>

                    {/* Diagnosis * */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="exam-diagnosis"
                        className="block text-xs sm:text-sm font-bold text-stone-900"
                      >
                        Diagnosis <span className="text-rose-500">*</span>
                      </label>
                      <SearchableSelectCombobox
                        id="exam-diagnosis"
                        value={diagnosis}
                        options={diagnosisSuggestions}
                        placeholder="Select or enter diagnosis"
                        hasError={Boolean(validationErrors.diagnosis)}
                        onChange={(val) => {
                          setDiagnosis(val)
                          if (validationErrors.diagnosis) {
                            setValidationErrors((prev) => ({ ...prev, diagnosis: '' }))
                          }
                        }}
                      />
                      {validationErrors.diagnosis && (
                        <p className="text-xs text-rose-600">{validationErrors.diagnosis}</p>
                      )}
                    </div>

                    {/* Overall Assessment * */}
                    <div className="space-y-2.5">
                      <span className="block text-xs sm:text-sm font-bold text-stone-900">
                        Overall Assessment <span className="text-rose-500">*</span>
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                        {assessmentOptions.map((opt) => {
                          const isSelected = overallAssessment === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setOverallAssessment(opt.value)
                                if (opt.value === 'Requires Treatment') {
                                  setMobileTreatmentExpanded(true)
                                }
                                if (validationErrors.overallAssessment) {
                                  setValidationErrors((prev) => ({
                                    ...prev,
                                    overallAssessment: '',
                                  }))
                                }
                              }}
                              className={`text-left px-3.5 py-3 min-h-[54px] sm:min-h-[62px] rounded-xl border transition-all flex items-center gap-2.5 ${
                                isSelected
                                  ? 'border-[#73BE84] bg-[#EFF7F0]'
                                  : 'border-stone-200/90 bg-white hover:border-emerald-300'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'border-2 border-[#116B34] bg-white'
                                    : 'border-[1.5px] border-stone-300 bg-white'
                                }`}
                              >
                                {isSelected && (
                                  <span className="w-2.5 h-2.5 rounded-full bg-[#116B34]" />
                                )}
                              </span>
                              <span className="text-xs sm:text-[13px] font-bold text-stone-900 leading-snug">
                                {opt.title}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {validationErrors.overallAssessment && (
                        <p className="text-xs text-rose-600">
                          {validationErrors.overallAssessment}
                        </p>
                      )}
                    </div>

                    {/* Conditional Treatment Plan (only appears when Requires Treatment is selected) */}
                    {overallAssessment === 'Requires Treatment' && (
                      <div className="rounded-2xl bg-[#EFF7F0] border border-emerald-200/75 p-4 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Pill className="w-4 h-4 text-[#116B34] shrink-0" />
                            <h4 className="font-sora text-sm sm:text-base font-bold text-stone-900">
                              Treatment Plan
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setMobileTreatmentExpanded((prev) => !prev)}
                            aria-label="Toggle treatment plan details"
                            className="lg:hidden p-1 rounded-lg text-stone-600 hover:bg-white/70"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                mobileTreatmentExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {!mobileTreatmentExpanded && (
                          <p className="lg:hidden text-xs text-stone-700 leading-relaxed">
                            <span className="font-semibold">
                              {treatmentName || 'Treatment'}
                            </span>
                            {medicationName ? ` · ${medicationName}` : ''}
                            {dosage ? ` · ${dosage}` : ''}
                            {frequency ? ` · ${frequency}` : ''}
                            {` · ${formatShortMonthDay(treatmentStartDate)} – ${formatDisplayDate(treatmentEndDate)}`}
                          </p>
                        )}

                        <div
                          className={`space-y-3 ${
                            mobileTreatmentExpanded ? 'block' : 'hidden lg:block'
                          }`}
                        >
                          {/* Row 1: Treatment Name, Medication / Procedure, Dosage, Frequency */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3">
                            <div className="xl:col-span-3 space-y-1">
                              <label
                                htmlFor="treatment-name"
                                className="block text-xs font-bold text-stone-900"
                              >
                                Treatment Name <span className="text-rose-500">*</span>
                              </label>
                              <SelectWithOthers
                                id="treatment-name"
                                value={treatmentName}
                                options={TREATMENT_NAME_OPTIONS}
                                placeholder="Select treatment"
                                hasError={Boolean(validationErrors.treatmentName)}
                                selectClassName={`w-full px-3 py-2.5 rounded-xl border bg-white text-sm text-stone-900 focus:outline-none ${
                                  validationErrors.treatmentName
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-stone-200 focus:border-[#116B34]'
                                }`}
                                onChange={(val) => {
                                  setTreatmentName(val)
                                  if (validationErrors.treatmentName) {
                                    setValidationErrors((prev) => ({
                                      ...prev,
                                      treatmentName: '',
                                    }))
                                  }
                                }}
                              />
                              {validationErrors.treatmentName && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.treatmentName}
                                </p>
                              )}
                            </div>

                            <div className="xl:col-span-4 space-y-1">
                              <label
                                htmlFor="treatment-medication"
                                className="block text-xs font-bold text-stone-900"
                              >
                                Medication / Procedure <span className="text-rose-500">*</span>
                              </label>
                              <SearchableSelectCombobox
                                id="treatment-medication"
                                value={medicationName}
                                options={MEDICATION_SUGGESTIONS}
                                placeholder="Select or enter medication"
                                hasError={Boolean(validationErrors.medicationName)}
                                onChange={(val) => {
                                  setMedicationName(val)
                                  if (validationErrors.medicationName) {
                                    setValidationErrors((prev) => ({
                                      ...prev,
                                      medicationName: '',
                                    }))
                                  }
                                }}
                              />
                              {validationErrors.medicationName && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.medicationName}
                                </p>
                              )}
                            </div>

                            <div className="xl:col-span-2 space-y-1">
                              <label
                                htmlFor="treatment-dosage"
                                className="block text-xs font-bold text-stone-900"
                              >
                                Dosage <span className="text-rose-500">*</span>
                              </label>
                              <input
                                id="treatment-dosage"
                                type="text"
                                value={dosage}
                                onChange={(e) => {
                                  setDosage(e.target.value)
                                  if (validationErrors.dosage) {
                                    setValidationErrors((prev) => ({ ...prev, dosage: '' }))
                                  }
                                }}
                                placeholder="e.g., 0.5 mL"
                                className={`w-full px-3 py-2.5 rounded-xl border bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none ${
                                  validationErrors.dosage
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-stone-200 focus:border-[#116B34]'
                                }`}
                              />
                              {validationErrors.dosage && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.dosage}
                                </p>
                              )}
                            </div>

                            <div className="xl:col-span-3 space-y-1">
                              <label
                                htmlFor="treatment-frequency"
                                className="block text-xs font-bold text-stone-900"
                              >
                                Frequency <span className="text-rose-500">*</span>
                              </label>
                              <SelectWithOthers
                                id="treatment-frequency"
                                value={frequency}
                                options={FREQUENCY_OPTIONS}
                                placeholder="Select frequency"
                                hasError={Boolean(validationErrors.frequency)}
                                selectClassName={`w-full px-3 py-2.5 rounded-xl border bg-white text-sm text-stone-900 focus:outline-none ${
                                  validationErrors.frequency
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-stone-200 focus:border-[#116B34]'
                                }`}
                                onChange={(val) => {
                                  setFrequency(val)
                                  if (validationErrors.frequency) {
                                    setValidationErrors((prev) => ({
                                      ...prev,
                                      frequency: '',
                                    }))
                                  }
                                }}
                              />
                              {validationErrors.frequency && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.frequency}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Duration & Instructions for Keeper */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                            <div className="md:col-span-5 space-y-1">
                              <span className="block text-xs font-bold text-stone-900">
                                Duration <span className="text-rose-500">*</span>
                              </span>
                              <DurationRangePicker
                                startDate={treatmentStartDate}
                                durationDays={treatmentDurationDays}
                                hasError={Boolean(validationErrors.treatmentDuration)}
                                onChange={(nextStart, nextDays) => {
                                  setTreatmentStartDate(nextStart)
                                  setTreatmentDurationDays(nextDays)
                                  if (validationErrors.treatmentDuration) {
                                    setValidationErrors((prev) => ({
                                      ...prev,
                                      treatmentDuration: '',
                                    }))
                                  }
                                }}
                              />
                              {validationErrors.treatmentDuration && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.treatmentDuration}
                                </p>
                              )}
                            </div>

                            <div className="md:col-span-7 space-y-1">
                              <label
                                htmlFor="treatment-instructions"
                                className="block text-xs font-bold text-stone-900"
                              >
                                Instructions for Keeper <span className="text-rose-500">*</span>
                              </label>
                              <textarea
                                id="treatment-instructions"
                                rows={2}
                                value={instructionsForKeeper}
                                onChange={(e) => {
                                  setInstructionsForKeeper(e.target.value)
                                  if (validationErrors.instructionsForKeeper) {
                                    setValidationErrors((prev) => ({
                                      ...prev,
                                      instructionsForKeeper: '',
                                    }))
                                  }
                                }}
                                placeholder="Administer the medication once daily and monitor appetite and activity."
                                className={`w-full px-3.5 py-2 rounded-xl border bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none resize-none ${
                                  validationErrors.instructionsForKeeper
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-stone-200 focus:border-[#116B34]'
                                }`}
                              />
                              {validationErrors.instructionsForKeeper && (
                                <p className="text-[11px] text-rose-600">
                                  {validationErrors.instructionsForKeeper}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Remarks (Optional) */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="exam-additional-remarks"
                        className="block text-xs sm:text-sm font-bold text-stone-900"
                      >
                        Remarks <span className="text-stone-500 font-normal">(Optional)</span>
                      </label>
                      <div>
                        <textarea
                          id="exam-additional-remarks"
                          rows={3}
                          maxLength={500}
                          value={additionalRemarks}
                          onChange={(e) => setAdditionalRemarks(e.target.value)}
                          placeholder="Add additional clinical findings or assessment notes..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#116B34] resize-none"
                        />
                        <div className="text-right text-[11px] text-stone-500 tabular-nums mt-1">
                          {additionalRemarks.length} / 500
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* STEP 3 – REVIEW & SAVE */
                  <div className="space-y-4 flex-1">
                    {/* Checkup Information Summary */}
                    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#116B34]" />
                          <h3 className="font-sora text-sm sm:text-base font-bold text-stone-900">
                            Checkup Information
                          </h3>
                        </div>
                        <ModalCheckupTypeBadge checkupType={standardizedType} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-stone-500 font-medium block">Schedule</span>
                          <span className="text-stone-900 font-semibold tabular-nums mt-0.5 block">
                            {scheduleText}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 font-medium block">Requested by</span>
                          <span className="text-stone-900 font-semibold mt-0.5 block">
                            {effectiveRequestedBy}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 font-medium block">Reason / Concern</span>
                          <span className="text-stone-800 mt-0.5 block leading-relaxed">
                            {effectiveReason}
                          </span>
                        </div>
                      </div>

                      {linkedObservation && (
                        <div className="mt-2 pt-3 border-t border-stone-100">
                          <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/70 p-3 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-[#116B34] inline-flex items-center gap-1">
                                <PawPrint className="w-3 h-3" />
                                <span>Keeper&apos;s Observation (Read-Only)</span>
                              </span>
                              <span className="text-stone-500 tabular-nums">
                                {formatReportedAt(linkedObservation.reportedAt)}
                              </span>
                            </div>
                            <p className="text-xs text-stone-700 leading-relaxed">
                              {linkedObservation.concern}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Physical Examination Summary */}
                    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 space-y-4">
                      <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="w-4 h-4 text-[#116B34]" />
                          <h3 className="font-sora text-sm sm:text-base font-bold text-stone-900">
                            Physical Examination Summary
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/90 bg-emerald-50/70 hover:bg-emerald-100/80 text-xs font-semibold text-[#116B34] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Physical Examination</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 rounded-xl bg-[#F8FAF8] border border-stone-200/70">
                          <span className="text-[11px] font-medium text-stone-500 block">
                            Weight
                          </span>
                          <span className="font-sora text-sm font-bold text-stone-900 tabular-nums mt-0.5 block">
                            {weightKg ? `${weightKg} kg` : 'Not recorded'}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F8FAF8] border border-stone-200/70">
                          <span className="text-[11px] font-medium text-stone-500 block">
                            Temperature
                          </span>
                          <span className="font-sora text-sm font-bold text-stone-900 tabular-nums mt-0.5 block">
                            {temperatureC.trim() ? `${temperatureC.trim()} °C` : 'Not recorded'}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F8FAF8] border border-stone-200/70">
                          <span className="text-[11px] font-medium text-stone-500 block">
                            Heart Rate
                          </span>
                          <span className="font-sora text-sm font-bold text-stone-900 tabular-nums mt-0.5 block">
                            {heartRateBpm.trim() ? `${heartRateBpm.trim()} bpm` : 'Not recorded'}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F8FAF8] border border-stone-200/70">
                          <span className="text-[11px] font-medium text-stone-500 block">
                            Respiratory Rate
                          </span>
                          <span className="font-sora text-sm font-bold text-stone-900 tabular-nums mt-0.5 block">
                            {respiratoryRateBpm.trim()
                              ? `${respiratoryRateBpm.trim()} breaths/min`
                              : 'Not recorded'}
                          </span>
                        </div>
                      </div>

                      <div className="divide-y divide-stone-100 text-xs sm:text-sm border border-stone-200/70 rounded-xl overflow-hidden">
                        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr] px-3.5 py-2.5 bg-white">
                          <span className="font-semibold text-stone-600">General Appearance</span>
                          <span className="text-stone-900 font-medium">{generalAppearance}</span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr] px-3.5 py-2.5 bg-white">
                          <span className="font-semibold text-stone-600">Body Condition</span>
                          <span className="text-stone-800">{bodyCondition || 'Not specified'}</span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr] px-3.5 py-2.5 bg-white">
                          <span className="font-semibold text-stone-600">
                            Skin / Coat / Feathers
                          </span>
                          <span className="text-stone-800">
                            {skinCoatFeathers || 'Not specified'}
                          </span>
                        </div>
                        <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr] px-3.5 py-2.5 bg-white">
                          <span className="font-semibold text-stone-600">Respiratory</span>
                          <span className="text-stone-800">{respiratory || 'Not specified'}</span>
                        </div>
                        {integumentOthers.trim() && (
                          <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr] px-3.5 py-2.5 bg-white">
                            <span className="font-semibold text-stone-600">
                              Integument / Others
                            </span>
                            <span className="text-stone-800 leading-relaxed">
                              {integumentOthers.trim()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Assessment & Treatment Summary */}
                    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 space-y-3.5">
                      <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="w-4 h-4 text-[#116B34]" />
                          <h3 className="font-sora text-sm sm:text-base font-bold text-stone-900">
                            Assessment &amp; Treatment Summary
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/90 bg-emerald-50/70 hover:bg-emerald-100/80 text-xs font-semibold text-[#116B34] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Assessment &amp; Treatment</span>
                        </button>
                      </div>

                      <div className="space-y-3 text-xs sm:text-sm">
                        <div>
                          <span className="font-semibold text-stone-600 block">Diagnosis</span>
                          <p className="text-stone-900 font-semibold mt-0.5">
                            {diagnosis.trim() || 'Not specified'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-stone-600">Overall Assessment:</span>
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                              overallAssessment === 'Healthy'
                                ? 'bg-emerald-50 text-[#116B34] border-emerald-200'
                                : overallAssessment === 'Requires Treatment'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : overallAssessment === 'Requires Further Examination'
                                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {overallAssessment}
                          </span>
                        </div>

                        {overallAssessment === 'Requires Treatment' && (
                          <div className="rounded-xl bg-[#EFF7F0] border border-emerald-200/80 p-3.5 space-y-2.5">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#116B34]">
                              <Pill className="w-4 h-4 shrink-0" />
                              <span>Treatment Plan</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                              <div>
                                <span className="text-stone-500 block">Treatment Name</span>
                                <span className="font-semibold text-stone-900">
                                  {treatmentName}
                                </span>
                              </div>
                              <div>
                                <span className="text-stone-500 block">
                                  Medication / Procedure
                                </span>
                                <span className="font-semibold text-stone-900">
                                  {medicationName}
                                </span>
                              </div>
                              <div>
                                <span className="text-stone-500 block">Dosage &amp; Frequency</span>
                                <span className="font-semibold text-stone-900">
                                  {dosage} · {frequency}
                                </span>
                              </div>
                              <div>
                                <span className="text-stone-500 block">Duration</span>
                                <span className="font-semibold text-stone-900 tabular-nums">
                                  {formatDisplayDate(treatmentStartDate)} –{' '}
                                  {formatDisplayDate(treatmentEndDate)} ({treatmentDurationDays}{' '}
                                  {treatmentDurationDays === 1 ? 'day' : 'days'})
                                </span>
                              </div>
                            </div>
                            <div className="pt-1 border-t border-emerald-200/60 text-xs">
                              <span className="text-stone-500 block">Instructions for Keeper</span>
                              <p className="text-stone-800 mt-0.5 leading-relaxed">
                                {instructionsForKeeper}
                              </p>
                            </div>
                          </div>
                        )}

                        <div>
                          <span className="font-semibold text-stone-600 block">Remarks</span>
                          <p className="text-stone-800 leading-relaxed mt-0.5">
                            {additionalRemarks.trim() || 'No additional remarks recorded.'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{submitError}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 4. STICKY FOOTER (NO BACK BUTTON) */}
        {!savedOutcome && (
          <footer className="px-4 sm:px-6 py-3.5 border-t border-stone-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-2 text-xs text-stone-600">
              <Cloud className="w-4 h-4 text-[#116B34]" />
              <span>Auto-saved as draft</span>
            </span>

            <div className="w-full sm:w-auto sm:ml-auto">
              {step === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep1()) {
                      setStep(2)
                    }
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm font-semibold shadow-xs transition-colors"
                >
                  <span>Next: Assessment &amp; Treatment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep2()) {
                      setStep(3)
                    }
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] text-white text-sm font-semibold shadow-xs transition-colors"
                >
                  <span>Next: Review &amp; Save</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 3 && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleSaveExamination()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#116B34] hover:bg-[#0D572A] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-xs transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving Examination...' : 'Save Examination'}</span>
                </button>
              )}
            </div>
          </footer>
        )}

        {/* READ-ONLY WEIGHT HISTORY MODAL */}
        {weightHistoryOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
              onClick={() => setWeightHistoryOpen(false)}
            />
            <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#116B34] flex items-center justify-center">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-sora text-base font-bold text-stone-900">
                      Weight History
                    </h3>
                    <p className="text-xs text-stone-500">
                      {animal.id} {animal.name} · Read-only historical records
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWeightHistoryOpen(false)}
                  aria-label="Close weight history"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
                {animalWeightHistory.length === 0 ? (
                  <p className="text-xs text-stone-500 text-center py-6">
                    No historical weight records logged for {animal.name}.
                  </p>
                ) : (
                  animalWeightHistory.map((entry, idx) => (
                    <div
                      key={`${entry.date}-${entry.weightKg}-${idx}`}
                      className="p-3.5 rounded-xl bg-[#F8FAF8] border border-stone-200/80 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-bold text-stone-900 tabular-nums">
                          {formatDisplayDate(entry.date)}
                        </p>
                        {entry.note && <p className="text-xs text-stone-600">{entry.note}</p>}
                        {entry.recordedBy && (
                          <p className="text-[11px] text-stone-500">
                            Recorded by {entry.recordedBy}
                          </p>
                        )}
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-bold text-[#116B34] tabular-nums shrink-0">
                        {entry.weightKg} kg
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="px-5 py-3 border-t border-stone-100 bg-stone-50/60 flex items-center justify-between gap-3">
                <span className="text-[11px] text-stone-500 inline-flex items-center gap-1">
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Historical records are read-only</span>
                </span>
                <button
                  type="button"
                  onClick={() => setWeightHistoryOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function NewExaminationDialog({
  initialAnimalId,
  initialCaseId,
  existingExamination,
  followUpIdToComplete,
  onClose,
  onCreated,
}: Omit<NewExaminationModalProps, 'isOpen' | 'steppedWorkflow'>) {
  const { data, todayISO, createExamination, updateExamination, completeFollowUp } = useVetData()

  const activeAnimals = useMemo(
    () => (data?.animals ?? []).filter((a) => !a.archived),
    [data],
  )

  const [animalId, setAnimalId] = useState(
    () => existingExamination?.animalId || initialAnimalId || activeAnimals[0]?.id || '',
  )
  const [caseMode, setCaseMode] = useState<'routine' | 'existing' | 'new'>(() =>
    existingExamination?.caseId || initialCaseId ? 'existing' : 'routine',
  )
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    () => existingExamination?.caseId || initialCaseId || '',
  )
  const [reportedConcern, setReportedConcern] = useState('')
  const [priority, setPriority] = useState<AttentionPriority>('Medium')
  const [examType, setExamType] = useState<ExamType>(() => {
    return (
      existingExamination?.examType ||
      (initialCaseId ? 'Follow-up Examination' : 'Routine Checkup')
    )
  })
  const [scheduledDate, setScheduledDate] = useState(
    () => existingExamination?.scheduledDate || todayISO,
  )
  const [scheduledTime, setScheduledTime] = useState(
    () => existingExamination?.scheduledTime || '09:00 AM',
  )
  const [status, setStatus] = useState<ExamStatus>(() =>
    existingExamination ? 'Completed' : 'In Progress',
  )
  const [findingStatus, setFindingStatus] = useState<FindingStatus>(
    () => existingExamination?.findingStatus || 'Healthy / Stable',
  )
  const [vitals, setVitals] = useState(() => existingExamination?.vitals || '')
  const [clinicalNotes, setClinicalNotes] = useState(
    () => existingExamination?.clinicalNotes || '',
  )
  const [formError, setFormError] = useState<string | null>(null)

  const openCasesForAnimal = useMemo(() => {
    if (!data || !animalId) return []
    return data.medicalCases.filter(
      (c) => c.animalId === animalId && c.status !== 'Cleared' && c.status !== 'Closed',
    )
  }, [data, animalId])

  const effectiveCaseId =
    selectedCaseId && openCasesForAnimal.some((c) => c.id === selectedCaseId)
      ? selectedCaseId
      : openCasesForAnimal[0]?.id || ''

  if (!data) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (existingExamination) {
      updateExamination(existingExamination.id, {
        status,
        findingStatus: status === 'Completed' || status === 'In Progress' ? findingStatus : undefined,
        vitals: vitals.trim() || undefined,
        clinicalNotes: clinicalNotes.trim() || undefined,
      })
      onClose()
      return
    }

    if (!animalId) {
      setFormError('Please select an animal from the Animal Management registry.')
      return
    }

    if (caseMode === 'existing' && !effectiveCaseId) {
      setFormError('Please select an active medical case or switch to Routine / New Case.')
      return
    }

    const res = createExamination({
      animalId,
      caseId: caseMode === 'existing' ? effectiveCaseId : null,
      openNewCase: caseMode === 'new',
      reportedConcern: caseMode === 'new' ? reportedConcern : undefined,
      priority: caseMode === 'new' ? priority : undefined,
      examType,
      scheduledDate,
      scheduledTime,
      status,
      findingStatus: status === 'Completed' || status === 'In Progress' ? findingStatus : undefined,
      vitals,
      clinicalNotes,
    })

    if (!res.ok) {
      setFormError(res.error || 'Could not save examination.')
      return
    }

    if (followUpIdToComplete && status === 'Completed') {
      completeFollowUp(followUpIdToComplete, clinicalNotes)
    }

    if (res.examId && onCreated) {
      onCreated(res.examId)
    }
    onClose()
  }

  const targetAnimal = activeAnimals.find((a) => a.id === animalId)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="font-sora text-lg font-bold text-stone-900">
              {existingExamination ? 'Clinical Examination' : 'New Veterinary Examination'}
            </h2>
            <p className="text-xs text-stone-500">
              {targetAnimal
                ? `${examType} · ${targetAnimal.id} ${targetAnimal.name} (${targetAnimal.species})`
                : 'Schedule or record a clinical examination for an existing FERONIA animal.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label="Close examination modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {!existingExamination && (
            <>
              <div>
                <label
                  htmlFor="exam-animal"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Animal *
                </label>
                <select
                  id="exam-animal"
                  value={animalId}
                  onChange={(e) => {
                    setAnimalId(e.target.value)
                    setSelectedCaseId('')
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                >
                  {activeAnimals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} · {a.name} ({a.species}) — {a.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Clinical Case Link
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCaseMode('routine')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                      caseMode === 'routine'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Routine / No Case
                  </button>
                  <button
                    type="button"
                    disabled={openCasesForAnimal.length === 0}
                    onClick={() => setCaseMode('existing')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                      caseMode === 'existing'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Existing Case ({openCasesForAnimal.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaseMode('new')}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                      caseMode === 'new'
                        ? 'bg-green-900 text-white border-green-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Open New Case
                  </button>
                </div>
              </div>

              {caseMode === 'existing' && openCasesForAnimal.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Select Active Medical Case *
                  </label>
                  <select
                    value={effectiveCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {openCasesForAnimal.map((mc) => (
                      <option key={mc.id} value={mc.id}>
                        {mc.id} · {mc.reportedConcern} ({mc.priority})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {caseMode === 'new' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
                      Reported Concern *
                    </label>
                    <input
                      type="text"
                      required
                      value={reportedConcern}
                      onChange={(e) => setReportedConcern(e.target.value)}
                      placeholder="e.g. Reduced appetite, limping"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as AttentionPriority)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-900"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Normal">Normal</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Examination Type
              </label>
              <select
                disabled={Boolean(existingExamination)}
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white disabled:bg-stone-50 focus:outline-none focus:border-green-900"
              >
                {STANDARDIZED_CHECKUP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="Regular Checkup">Regular Checkup</option>
                <option value="Periodic Health Assessment">Periodic Health Assessment</option>
                <option value="Follow-up Examination">Follow-up Examination</option>
                <option value="Treatment Reassessment">Treatment Reassessment</option>
                <option value="Emergency Assessment">Emergency Assessment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Examination Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {!existingExamination && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Scheduled Time
                </label>
                <input
                  type="text"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  placeholder="e.g. 09:00 AM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
            </div>
          )}

          {(status === 'Completed' || status === 'In Progress') && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Clinical Finding
                  </label>
                  <select
                    value={findingStatus}
                    onChange={(e) => setFindingStatus(e.target.value as FindingStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    <option value="Healthy / Stable">Healthy / Stable</option>
                    <option value="Observation Needed">Observation Needed</option>
                    <option value="Requires Treatment">Requires Treatment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Vitals (Optional)
                  </label>
                  <input
                    type="text"
                    value={vitals}
                    onChange={(e) => setVitals(e.target.value)}
                    placeholder="e.g. Weight 3.4 kg · Temp 38.5°C"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {findingStatus === 'Healthy / Stable' && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs text-green-950">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Healthy or stable animals do not automatically require prescriptions.
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Clinical Notes
            </label>
            <textarea
              rows={2}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Observations, physical exam notes, or assessment summary..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
            />
          </div>

          {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-green-900 text-white text-sm font-semibold hover:bg-green-950"
            >
              {existingExamination ? 'Save Examination' : 'Create Examination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
