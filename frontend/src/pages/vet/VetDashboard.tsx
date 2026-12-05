import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CalendarCheck2,
  ChevronRight,
  ClipboardList,
  PawPrint,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import AnimalClinicalDrawer from '../../components/vet/AnimalClinicalDrawer'
import NewExaminationModal from '../../components/vet/NewExaminationModal'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import { AnimalAvatar } from '../../components/vet/VetSharedUI'
import { useVetData } from '../../context/VetDataContext'
import type {
  AnimalRecord,
  AttentionPriority,
  ExaminationRecord,
  TreatmentRecord,
} from '../../types/veterinary'
import {
  getAssignedAnimalIds,
  getLatestKeeperUpdate,
  getUnreviewedKeeperUpdatesCount,
} from '../../utils/clinicalTasks'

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

function formatShortDate(isoDate: string): string {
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

function getTimeGreeting(date: Date): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning, Dr. Vet!'
  if (hour < 18) return 'Good afternoon, Dr. Vet!'
  return 'Good evening, Dr. Vet!'
}

function formatBannerDate(date: Date): { formattedDate: string; weekday: string } {
  return {
    formattedDate: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    weekday: date.toLocaleDateString('en-US', { weekday: 'long' }),
  }
}

function DashboardAnimalThumb({
  src,
  name,
}: {
  src?: string
  name: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        aria-label={name}
        className="w-14 h-11 sm:w-[60px] sm:h-12 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-[#116B34] font-sora font-bold text-xs shrink-0"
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
      className="w-14 h-11 sm:w-[60px] sm:h-12 rounded-xl object-cover border border-stone-200/70 bg-stone-100 shrink-0"
    />
  )
}

function TreatmentPriorityPill({ priority }: { priority: AttentionPriority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-100/90 text-rose-700 whitespace-nowrap">
        High
      </span>
    )
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100/90 text-amber-800 whitespace-nowrap">
        Medium
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DDF5E3] text-[#116B34] whitespace-nowrap">
      Low
    </span>
  )
}

function WelcomeBannerNatureBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-y-0 right-0 w-44 sm:w-80 overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-emerald-50/35 to-emerald-100/55" />
      <svg
        viewBox="0 0 340 120"
        className="relative w-full h-full"
        preserveAspectRatio="xMaxYMax slice"
      >
        <defs>
          <linearGradient id="vetDashHillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9BD6AD" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#4E9E6B" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="vetDashHillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3EA35C" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#17723B" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Distant rolling hill */}
        <path
          d="M55 120 Q135 88 215 100 Q285 110 340 82 L340 120 Z"
          fill="url(#vetDashHillBack)"
        />

        {/* Subtle birds */}
        <g stroke="#4E9B69" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.55">
          <path d="M188 22 Q192 18 196 22 Q200 18 204 22" />
          <path d="M212 31 Q215 28 218 31 Q221 28 224 31" />
        </g>

        {/* Giraffe silhouette */}
        <g transform="translate(184, 34)" fill="#58A874" fillOpacity="0.68">
          <path d="M28 66 L29 44 C26 42 22 41 19 42 L17 66 L14 66 L16 40 C15 35 19 32 25 32 L30 12 L29 7 L31 5 L32 8 L35 6 L37 8 L34 11 C36 12 37 14 35 16 L32 16 L31 35 C34 38 35 42 34 48 L36 66 L33 66 L31 48 L30 66 Z" />
        </g>

        {/* Acacia / canopy tree on the right */}
        <g fill="#429E60" fillOpacity="0.72">
          <rect x="275" y="46" width="5" height="54" rx="2" />
          <path d="M277 62 L263 49 L266 46 L277 57 Z" />
          <path d="M278 55 L292 42 L295 45 L278 60 Z" />
          <circle cx="277" cy="30" r="21" />
          <circle cx="258" cy="39" r="15" />
          <circle cx="297" cy="37" r="15" />
          <circle cx="276" cy="16" r="13" />
        </g>

        {/* Small fawn / antelope silhouette */}
        <g transform="translate(232, 74)" fill="#388E56" fillOpacity="0.72">
          <path d="M6 25 L7 16 C7 13 10 11 14 11 C17 11 19 9 20 5 L23 4 L24 6 L21 8 L20 14 L22 25 L20 25 L18 17 L12 17 L10 25 L8 25 L9 17 Z" />
        </g>

        {/* Foreground grass mound */}
        <path
          d="M110 120 Q195 96 268 104 Q306 108 340 94 L340 120 Z"
          fill="url(#vetDashHillFront)"
        />
      </svg>
    </div>
  )
}

const PRIORITY_SORT_WEIGHT: Record<AttentionPriority, number> = {
  High: 0,
  Medium: 1,
  Normal: 2,
}

export default function VetDashboard() {
  const {
    data,
    loading,
    error,
    reload,
    assignedCheckups,
  } = useVetData()

  const [now, setNow] = useState(() => new Date())
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null)
  const [examModalState, setExamModalState] = useState<{
    open: boolean
    animalId?: string | null
    caseId?: string | null
    existingExamination?: ExaminationRecord | null
  }>({ open: false })

  const mobileSearchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus()
    }
  }, [mobileSearchOpen])

  const greeting = getTimeGreeting(now)
  const { formattedDate, weekday } = formatBannerDate(now)
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const animalMap = useMemo(
    () => new Map((data?.animals ?? []).map((a) => [a.id, a])),
    [data],
  )

  const caseMap = useMemo(
    () => new Map((data?.medicalCases ?? []).map((mc) => [mc.id, mc])),
    [data],
  )

  const activeAnimalIds = useMemo(
    () => new Set((data?.animals ?? []).filter((a) => !a.archived).map((a) => a.id)),
    [data],
  )

  // Summary Card 1: Animals Under Care (matches VetAnimals "My Patients")
  const animalsUnderCareCount = useMemo(
    () => getAssignedAnimalIds(data).size,
    [data],
  )

  // Summary Card 2: Upcoming Checkups (scheduled/in-progress checkups + pending follow-ups)
  const pendingFollowUpsList = useMemo(() => {
    if (!data) return []
    return data.followUps
      .filter((fu) => fu.status === 'Pending' && activeAnimalIds.has(fu.animalId))
      .map((fu) => ({
        followUp: fu,
        animal: animalMap.get(fu.animalId),
      }))
      .filter((item): item is { followUp: (typeof data.followUps)[number]; animal: AnimalRecord } =>
        Boolean(item.animal && !item.animal.archived),
      )
      .sort((a, b) => {
        const dateCmp = a.followUp.dueDate.localeCompare(b.followUp.dueDate)
        if (dateCmp !== 0) return dateCmp
        return a.followUp.dueTime.localeCompare(b.followUp.dueTime)
      })
  }, [data, activeAnimalIds, animalMap])

  const upcomingCheckupsTotal = assignedCheckups.length + pendingFollowUpsList.length

  // Summary Card 3: Treatment Updates (Keeper updates waiting for Vet review)
  const unreviewedTreatmentUpdatesCount = useMemo(() => {
    if (!data) return 0
    return data.treatments.reduce((total, tr) => {
      if (!activeAnimalIds.has(tr.animalId)) return total
      return total + getUnreviewedKeeperUpdatesCount(tr)
    }, 0)
  }, [data, activeAnimalIds])

  // Instant Animal Search matches
  const matchingAnimals = useMemo(() => {
    if (!data || !normalizedQuery) return []
    return data.animals.filter(
      (a) =>
        !a.archived &&
        (a.id.toLowerCase().includes(normalizedQuery) ||
          a.name.toLowerCase().includes(normalizedQuery) ||
          a.species.toLowerCase().includes(normalizedQuery)),
    )
  }, [data, normalizedQuery])

  // Left Panel: Recent Treatment Updates (Keeper progress reports on active treatments)
  const recentTreatmentUpdates = useMemo(() => {
    if (!data) return []

    const rows = data.treatments
      .filter((tr) => tr.status === 'Active' && activeAnimalIds.has(tr.animalId))
      .map((treatment) => {
        const animal = animalMap.get(treatment.animalId)
        const latestKeeper = getLatestKeeperUpdate(treatment)
        if (!animal || !latestKeeper) return null

        const linkedCase = caseMap.get(treatment.caseId)
        const priority: AttentionPriority = linkedCase?.priority ?? 'Normal'
        const unreviewedCount = getUnreviewedKeeperUpdatesCount(treatment)

        return {
          treatment,
          animal,
          latestKeeper,
          priority,
          unreviewedCount,
        }
      })
      .filter(
        (
          row,
        ): row is {
          treatment: TreatmentRecord
          animal: AnimalRecord
          latestKeeper: NonNullable<ReturnType<typeof getLatestKeeperUpdate>>
          priority: AttentionPriority
          unreviewedCount: number
        } => Boolean(row),
      )
      .sort((a, b) => {
        const prioDiff = PRIORITY_SORT_WEIGHT[a.priority] - PRIORITY_SORT_WEIGHT[b.priority]
        if (prioDiff !== 0) return prioDiff
        if (a.unreviewedCount !== b.unreviewedCount) {
          return b.unreviewedCount - a.unreviewedCount
        }
        return b.latestKeeper.createdAt.localeCompare(a.latestKeeper.createdAt)
      })

    if (!normalizedQuery) return rows.slice(0, 3)

    return rows.filter(({ animal, treatment }) => {
      const displayTreatment = treatment.treatmentName || treatment.medicationName
      return (
        animal.id.toLowerCase().includes(normalizedQuery) ||
        animal.name.toLowerCase().includes(normalizedQuery) ||
        animal.species.toLowerCase().includes(normalizedQuery) ||
        displayTreatment.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [data, activeAnimalIds, animalMap, caseMap, normalizedQuery])

  // Right Panel: Upcoming Checkups (Admin-scheduled examinations + follow-ups fallback)
  const upcomingCheckupRows = useMemo(() => {
    const checkupItems = assignedCheckups.map(({ examination, animal }) => ({
      id: examination.id,
      animal,
      date: examination.scheduledDate,
      time: examination.scheduledTime,
      href: `/vet/follow-ups?examId=${encodeURIComponent(examination.id)}`,
      searchLabel: examination.examType,
    }))

    const combined =
      checkupItems.length > 0
        ? checkupItems
        : pendingFollowUpsList.map(({ followUp, animal }) => ({
            id: followUp.id,
            animal,
            date: followUp.dueDate,
            time: followUp.dueTime,
            href: `/vet/follow-ups?followUpId=${encodeURIComponent(followUp.id)}`,
            searchLabel: followUp.reason,
          }))

    if (!normalizedQuery) return combined.slice(0, 3)

    return combined.filter(
      (item) =>
        item.animal.id.toLowerCase().includes(normalizedQuery) ||
        item.animal.name.toLowerCase().includes(normalizedQuery) ||
        item.animal.species.toLowerCase().includes(normalizedQuery) ||
        item.searchLabel.toLowerCase().includes(normalizedQuery),
    )
  }, [assignedCheckups, pendingFollowUpsList, normalizedQuery])

  return (
    <VetLayout
      onSelectAnimal={(id) => setSelectedAnimalId(id)}
      onSearchClick={() => setMobileSearchOpen((prev) => !prev)}
      searchActive={mobileSearchOpen || normalizedQuery.length > 0}
    >
      {/* 1. Dashboard Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4 mb-4 sm:mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="w-6 h-6 sm:w-7 sm:h-7 text-[#116B34] shrink-0" />
            <h1 className="font-sora text-[22px] sm:text-[26px] font-extrabold tracking-tight text-stone-900 truncate">
              Veterinarian Dashboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5 sm:mt-1 leading-snug">
            Clinical overview, treatment updates from keepers, and scheduled checkups.
          </p>
        </div>

        {/* Desktop Search + Circular QR Scanner + Notifications + Profile */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <VetHeaderActions onSelectAnimal={(id) => setSelectedAnimalId(id)} />
        </div>
      </header>

      {/* Mobile Collapsible Search Bar (triggered from top-bar Search button) */}
      {(mobileSearchOpen || normalizedQuery.length > 0) && (
        <div className="lg:hidden mb-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search animal (ID or name)..."
              aria-label="Search animal by ID or name"
              className="w-full pl-9 pr-9 py-2.5 rounded-full bg-white border border-stone-200/90 text-sm text-stone-900 placeholder-stone-400 shadow-2xs focus:outline-none focus:border-[#116B34]"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setMobileSearchOpen(false)
              }}
              aria-label="Close animal search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Instant Registry Search Results Strip */}
      {normalizedQuery && (
        <section
          aria-label="Animal search results"
          className="mb-4 sm:mb-5 bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Animal Registry Matches ({matchingAnimals.length})
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-medium text-[#116B34] hover:underline"
            >
              Clear
            </button>
          </div>

          {matchingAnimals.length === 0 ? (
            <p className="text-sm text-stone-500 py-2">
              No animals found matching &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {matchingAnimals.map((animal) => (
                <button
                  key={animal.id}
                  type="button"
                  onClick={() => setSelectedAnimalId(animal.id)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-stone-200/70 hover:border-[#116B34]/40 hover:bg-emerald-50/40 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AnimalAvatar src={animal.image} name={animal.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">
                        {animal.id} {animal.name}
                      </p>
                      <p className="text-xs text-stone-500 truncate">{animal.species}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2. Welcome Banner */}
      <section
        aria-label="Daily greeting and date"
        className="relative mb-2.5 md:mb-5 bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-4 sm:px-6 sm:py-5 overflow-hidden"
      >
        <WelcomeBannerNatureBackdrop />

        <div className="relative z-10 flex items-center justify-between gap-4">
          {/* Greeting Left */}
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 pr-24 sm:pr-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#EFF7F0] border border-emerald-100 text-[#116B34] flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sora text-base sm:text-xl font-bold text-[#116B34] tracking-tight truncate">
                {greeting}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-snug">
                Here&apos;s the latest updates and your upcoming clinical tasks.
              </p>
            </div>
          </div>

          {/* Desktop Date Right */}
          <div className="hidden md:flex items-center gap-4 md:pr-28 lg:pr-36 shrink-0">
            <div className="h-11 w-px bg-stone-200/90" aria-hidden="true" />
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/95 border border-stone-200/80 text-[#116B34] flex items-center justify-center shrink-0 shadow-2xs">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <span className="block text-[11px] font-medium text-stone-500">Today is</span>
                <span className="block font-sora text-base lg:text-lg font-extrabold text-[#116B34] tabular-nums mt-0.5">
                  {formattedDate}
                </span>
                <span className="block text-xs font-semibold text-stone-700 mt-0.5">
                  {weekday}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Compact Date Bar (matches phone layout directly under welcome card) */}
      <Link
        to="/vet/follow-ups"
        className="md:hidden mb-3.5 bg-white rounded-xl border border-stone-200/75 shadow-[0_1px_6px_rgba(15,23,42,0.03)] px-3.5 py-2.5 flex items-center justify-between gap-2 active:bg-stone-50 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <p className="text-xs text-stone-600 truncate">
            Today is{' '}
            <span className="font-sora font-bold text-[#116B34] tabular-nums">
              {formattedDate}
            </span>{' '}
            <span className="font-medium text-stone-700">({weekday})</span>
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
      </Link>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mb-5 bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="font-sora text-sm font-bold text-rose-900">
              Unable to load veterinary records
            </h2>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-900 text-white text-xs font-semibold hover:bg-rose-800 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton State */}
      {loading && !data ? (
        <div className="space-y-4 sm:space-y-5" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 md:h-24 bg-white rounded-2xl border border-stone-200/80 p-4 animate-pulse"
              >
                <div className="h-4 w-20 bg-stone-100 rounded mb-3" />
                <div className="h-7 w-12 bg-stone-200 rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-72 bg-white rounded-2xl border border-stone-200/80 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        data && (
          <>
            {/* 3. Exactly Three Clickable Summary Cards */}
            <section
              aria-label="Veterinary summary metrics"
              className="grid grid-cols-3 gap-2 sm:gap-3.5 md:gap-4 mb-4 sm:mb-5"
            >
              {/* Card 1: Animals Under Care */}
              <Link
                to="/vet/animals?tab=patients"
                className="group bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:shadow-md transition-all p-2.5 sm:px-5 sm:py-4 flex flex-col md:flex-row items-center md:justify-between gap-2 md:gap-3 text-center md:text-left cursor-pointer"
              >
                <div className="flex flex-col md:flex-row items-center gap-2 md:gap-3.5 min-w-0 w-full">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-[#EFF7F0] text-[#116B34] flex items-center justify-center shrink-0">
                    <PawPrint className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] sm:text-xs md:text-[13px] font-semibold text-stone-700 leading-tight line-clamp-2 md:truncate">
                      Animals Under Care
                    </p>
                    <div className="mt-1.5 flex items-center justify-center md:justify-start gap-1.5 md:gap-2">
                      <span className="font-sora text-xl md:text-2xl font-extrabold text-stone-900 tabular-nums leading-none">
                        {animalsUnderCareCount}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 md:hidden shrink-0" />
                      <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DDF5E3] text-[#116B34] whitespace-nowrap">
                        Assigned
                      </span>
                    </div>
                  </div>
                </div>
                <span className="md:hidden inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DDF5E3] text-[#116B34] whitespace-nowrap">
                  Assigned
                </span>
                <ChevronRight className="hidden md:block w-4 h-4 text-stone-400 group-hover:text-[#116B34] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              {/* Card 2: Upcoming Checkups */}
              <Link
                to="/vet/follow-ups"
                className="group bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:shadow-md transition-all p-2.5 sm:px-5 sm:py-4 flex flex-col md:flex-row items-center md:justify-between gap-2 md:gap-3 text-center md:text-left cursor-pointer"
              >
                <div className="flex flex-col md:flex-row items-center gap-2 md:gap-3.5 min-w-0 w-full">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] sm:text-xs md:text-[13px] font-semibold text-stone-700 leading-tight line-clamp-2 md:truncate">
                      Upcoming Checkups
                    </p>
                    <div className="mt-1.5 flex items-center justify-center md:justify-start gap-1.5 md:gap-2">
                      <span className="font-sora text-xl md:text-2xl font-extrabold text-stone-900 tabular-nums leading-none">
                        {upcomingCheckupsTotal}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 md:hidden shrink-0" />
                      <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100/80 text-sky-700 whitespace-nowrap">
                        Scheduled
                      </span>
                    </div>
                  </div>
                </div>
                <span className="md:hidden inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100/80 text-sky-700 whitespace-nowrap">
                  Scheduled
                </span>
                <ChevronRight className="hidden md:block w-4 h-4 text-stone-400 group-hover:text-[#116B34] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              {/* Card 3: Treatment Updates */}
              <Link
                to="/vet/treatments?filter=needs-review"
                className="group bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:shadow-md transition-all p-2.5 sm:px-5 sm:py-4 flex flex-col md:flex-row items-center md:justify-between gap-2 md:gap-3 text-center md:text-left cursor-pointer"
              >
                <div className="flex flex-col md:flex-row items-center gap-2 md:gap-3.5 min-w-0 w-full">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <ClipboardList className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] sm:text-xs md:text-[13px] font-semibold text-stone-700 leading-tight line-clamp-2 md:truncate">
                      Treatment Updates
                    </p>
                    <div className="mt-1.5 flex items-center justify-center md:justify-start gap-1.5 md:gap-2">
                      <span className="font-sora text-xl md:text-2xl font-extrabold text-stone-900 tabular-nums leading-none">
                        {unreviewedTreatmentUpdatesCount}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 md:hidden shrink-0" />
                      <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100/80 text-rose-700 whitespace-nowrap">
                        Needs Review
                      </span>
                    </div>
                  </div>
                </div>
                <span className="md:hidden inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100/80 text-rose-700 whitespace-nowrap">
                  Needs Review
                </span>
                <ChevronRight className="hidden md:block w-4 h-4 text-stone-400 group-hover:text-[#116B34] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </section>

            {/* 4. Two Main Dashboard Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
              {/* Left Panel: Recent Treatment Updates */}
              <section
                aria-label="Recent Treatment Updates"
                className="bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col overflow-hidden"
              >
                <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3.5 border-b border-stone-100 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-[18px] h-[18px] text-[#116B34] shrink-0" />
                      <h2 className="font-sora text-[15px] sm:text-base font-bold text-stone-900 truncate">
                        Recent Treatment Updates
                      </h2>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 truncate">
                      Latest progress reports from keepers.
                    </p>
                  </div>

                  <Link
                    to="/vet/treatments"
                    className="text-xs font-semibold text-[#116B34] hover:text-[#0D572A] whitespace-nowrap shrink-0 mt-0.5"
                  >
                    View All &rarr;
                  </Link>
                </div>

                {recentTreatmentUpdates.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-stone-400 my-auto">
                    {normalizedQuery
                      ? 'No treatment updates match your search.'
                      : 'No keeper treatment updates recorded yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {recentTreatmentUpdates.map(({ treatment, animal, priority }) => {
                      const treatmentType = treatment.treatmentName || treatment.medicationName
                      return (
                        <Link
                          key={treatment.id}
                          to={`/vet/treatments?treatmentId=${encodeURIComponent(treatment.id)}`}
                          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <DashboardAnimalThumb src={animal.image} name={animal.name} />
                            <div className="min-w-0">
                              <p className="font-sora text-sm font-bold text-stone-900 truncate">
                                {animal.id} {animal.name}
                              </p>
                              <p className="text-xs text-stone-500 truncate mt-0.5">
                                {treatmentType}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                            <TreatmentPriorityPill priority={priority} />
                            <ChevronRight className="w-4 h-4 text-stone-400" />
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Right Panel: Upcoming Checkups */}
              <section
                aria-label="Upcoming Checkups"
                className="bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col overflow-hidden"
              >
                <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3.5 border-b border-stone-100 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CalendarCheck2 className="w-[18px] h-[18px] text-[#116B34] shrink-0" />
                      <h2 className="font-sora text-[15px] sm:text-base font-bold text-stone-900 truncate">
                        Upcoming Checkups
                      </h2>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 truncate">
                      Scheduled examinations set by the admin.
                    </p>
                  </div>

                  <Link
                    to="/vet/follow-ups"
                    className="text-xs font-semibold text-[#116B34] hover:text-[#0D572A] whitespace-nowrap shrink-0 mt-0.5"
                  >
                    View All &rarr;
                  </Link>
                </div>

                {upcomingCheckupRows.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-stone-400 my-auto">
                    {normalizedQuery
                      ? 'No upcoming checkups match your search.'
                      : 'No upcoming checkups scheduled.'}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {upcomingCheckupRows.map((item) => (
                      <Link
                        key={item.id}
                        to={item.href}
                        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <DashboardAnimalThumb src={item.animal.image} name={item.animal.name} />
                          <div className="min-w-0">
                            <p className="font-sora text-sm font-bold text-stone-900 truncate">
                              {item.animal.id} {item.animal.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate mt-0.5">
                              {item.animal.species}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right tabular-nums">
                            <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-stone-800 whitespace-nowrap">
                              <Calendar className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                              <span>{formatShortDate(item.date)}</span>
                            </div>
                            <p className="text-[11px] font-medium text-stone-500 mt-0.5 whitespace-nowrap">
                              {item.time}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )
      )}

      {/* Animal Clinical Profile Drawer (used by Quick Search, QR Scanner, and Notification Bell) */}
      <AnimalClinicalDrawer
        animalId={selectedAnimalId}
        onClose={() => setSelectedAnimalId(null)}
        onNewExamination={(animalId, caseId) => {
          setSelectedAnimalId(null)
          setExamModalState({ open: true, animalId, caseId })
        }}
      />

      {/* Start / Create Examination Modal */}
      <NewExaminationModal
        isOpen={examModalState.open}
        initialAnimalId={examModalState.animalId}
        initialCaseId={examModalState.caseId}
        existingExamination={examModalState.existingExamination}
        onClose={() => setExamModalState({ open: false })}
      />
    </VetLayout>
  )
}
