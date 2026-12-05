import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BriefcaseMedical,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PawPrint,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import AnimalClinicalDrawer from '../../components/vet/AnimalClinicalDrawer'
import NewExaminationModal from '../../components/vet/NewExaminationModal'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import { useVetData } from '../../context/VetDataContext'
import type { AnimalRecord, VetDashboardData } from '../../types/veterinary'

type VetHealthStatus =
  | 'Healthy'
  | 'On Treatment'
  | 'Under Monitoring'
  | 'Needs Checkup'

type CardFilterMode = 'all' | 'scheduled-today' | 'treatment' | 'attention'

const PAGE_SIZE = 5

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

const HEALTH_STATUS_OPTIONS: VetHealthStatus[] = [
  'Healthy',
  'On Treatment',
  'Under Monitoring',
  'Needs Checkup',
]

const healthStatusBadgeStyles: Record<VetHealthStatus, string> = {
  Healthy: 'bg-[#E4F4E7] text-[#15733A]',
  'On Treatment': 'bg-[#E3F1FD] text-[#1768B8]',
  'Under Monitoring': 'bg-[#FAF0D4] text-[#9A6B12]',
  'Needs Checkup': 'bg-[#FDE6E6] text-[#C82828]',
}

function formatCheckupDate(isoDate: string): string {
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

/**
 * Derives simple, accurate health status directly from saved veterinary records.
 */
function deriveVetHealthStatus(
  animal: AnimalRecord,
  data: VetDashboardData,
): VetHealthStatus {
  const activeCases = data.medicalCases.filter(
    (mc) => mc.animalId === animal.id && mc.status !== 'Cleared' && mc.status !== 'Closed',
  )
  const pendingObs = data.observationReports.filter(
    (obs) => obs.animalId === animal.id && obs.status === 'Pending Review',
  )
  const hasActiveTreatment = data.treatments.some(
    (tr) => tr.animalId === animal.id && tr.status === 'Active',
  )
  const hasMissedFollowUp = data.followUps.some(
    (fu) => fu.animalId === animal.id && fu.status === 'Missed',
  )

  if (
    animal.status === 'Injured' ||
    activeCases.some((mc) => mc.status === 'Open') ||
    pendingObs.some((obs) => obs.priority === 'High') ||
    hasMissedFollowUp
  ) {
    return 'Needs Checkup'
  }

  if (
    hasActiveTreatment ||
    animal.status === 'Under Treatment' ||
    activeCases.some((mc) => mc.status === 'Under Treatment')
  ) {
    return 'On Treatment'
  }

  if (
    animal.status === 'Under Observation' ||
    animal.status === 'Quarantine' ||
    activeCases.some((mc) => mc.status === 'Monitoring') ||
    pendingObs.some((obs) => obs.priority === 'Medium')
  ) {
    return 'Under Monitoring'
  }

  return 'Healthy'
}

function getLatestCompletedCheckupDate(
  animalId: string,
  data: VetDashboardData,
): string | null {
  const completedDates = data.examinations
    .filter((ex) => ex.animalId === animalId && ex.status === 'Completed')
    .map((ex) => ex.scheduledDate)
    .sort((a, b) => b.localeCompare(a))

  return completedDates[0] ?? null
}

function AnimalTablePhoto({ src, name }: { src?: string; name: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        aria-label={name}
        className="w-14 h-10 sm:w-[60px] sm:h-11 rounded-xl bg-[#EFF7F0] border border-emerald-200/70 flex items-center justify-center text-[#116B34] font-sora font-bold text-xs shrink-0"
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
      className="w-14 h-10 sm:w-[60px] sm:h-11 rounded-xl object-cover border border-stone-200/70 bg-stone-100 shrink-0"
    />
  )
}

function AssignedCardBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 64"
      className="pointer-events-none select-none hidden sm:block absolute bottom-0 right-0 w-24 h-14 text-emerald-700/20"
      fill="currentColor"
    >
      <path d="M0 64 Q36 46 68 53 Q90 58 110 46 L110 64 Z" />
      <g transform="translate(68, 12)">
        <rect x="14" y="20" width="3" height="24" rx="1" />
        <circle cx="15.5" cy="14" r="10" />
        <circle cx="8" cy="18" r="7" />
        <circle cx="23" cy="17" r="7" />
      </g>
      <g transform="translate(38, 28)">
        <path d="M8 22 L9 14 C9 11 12 10 15 10 C19 10 21 8 22 4 L24 2 L21 0 M24 2 L27 0 M22 4 C24 5 25 6 25 7 C25 8 23 9 22 9 L20 14 L22 22 L20 22 L18 15 L13 15 L11 22 L9 22 Z" />
      </g>
    </svg>
  )
}

export default function VetAnimals() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    data,
    loading,
    error,
    reload,
    todayISO,
  } = useVetData()

  const filterParam = searchParams.get('filter')
  const activeCardMode: CardFilterMode =
    filterParam === 'scheduled-today'
      ? 'scheduled-today'
      : filterParam === 'treatment'
        ? 'treatment'
        : filterParam === 'attention'
          ? 'attention'
          : 'all'

  const [searchQuery, setSearchQuery] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('All')
  const [statusOverride, setStatusOverride] = useState<{
    param: string | null
    value: VetHealthStatus | 'All'
  } | null>(null)
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: '',
    page: 1,
  })
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null)
  const [examModalState, setExamModalState] = useState<{
    open: boolean
    animalId?: string | null
    caseId?: string | null
  }>({ open: false })

  const statusFilter: VetHealthStatus | 'All' =
    statusOverride && statusOverride.param === filterParam
      ? statusOverride.value
      : filterParam === 'treatment'
        ? 'On Treatment'
        : filterParam === 'attention'
          ? 'Needs Checkup'
          : 'All'

  const setStatusFilter = (value: VetHealthStatus | 'All') => {
    setStatusOverride({ param: filterParam, value })
  }

  // Animals assigned to the Veterinarian's care (active cases, treatments, scheduled/in-progress exams, or pending follow-ups)
  const assignedAnimals = useMemo(() => {
    if (!data) return []
    const activeAnimals = data.animals.filter((a) => !a.archived)
    const vetName = data.currentVet.name
    const assignedIds = new Set<string>()

    data.medicalCases.forEach((mc) => {
      if (
        mc.status !== 'Cleared' &&
        mc.status !== 'Closed' &&
        (mc.attendingVet === vetName || Boolean(mc.attendingVet))
      ) {
        assignedIds.add(mc.animalId)
      }
    })

    data.treatments.forEach((tr) => {
      if (tr.status === 'Active' && (tr.prescribedByVet === vetName || Boolean(tr.prescribedByVet))) {
        assignedIds.add(tr.animalId)
      }
    })

    data.examinations.forEach((ex) => {
      if (
        (ex.status === 'Scheduled' || ex.status === 'In Progress') &&
        (ex.performedBy === vetName || Boolean(ex.performedBy))
      ) {
        assignedIds.add(ex.animalId)
      }
    })

    data.followUps.forEach((fu) => {
      if (fu.status === 'Pending' || fu.status === 'Missed') {
        assignedIds.add(fu.animalId)
      }
    })

    return activeAnimals.filter((a) => assignedIds.has(a.id))
  }, [data])

  // IDs of assigned animals with an examination or follow-up scheduled today
  const scheduledTodayAnimalIds = useMemo(() => {
    if (!data) return new Set<string>()
    const assignedIdSet = new Set(assignedAnimals.map((a) => a.id))
    const ids = new Set<string>()

    data.examinations.forEach((ex) => {
      if (
        assignedIdSet.has(ex.animalId) &&
        ex.scheduledDate === todayISO &&
        (ex.status === 'Scheduled' || ex.status === 'In Progress')
      ) {
        ids.add(ex.animalId)
      }
    })

    data.followUps.forEach((fu) => {
      if (assignedIdSet.has(fu.animalId) && fu.dueDate === todayISO && fu.status === 'Pending') {
        ids.add(fu.animalId)
      }
    })

    return ids
  }, [data, assignedAnimals, todayISO])

  // Enrich assigned animals with Health Status & Last Checkup date
  const enrichedAnimals = useMemo(() => {
    if (!data) return []
    return assignedAnimals.map((animal) => ({
      animal,
      healthStatus: deriveVetHealthStatus(animal, data),
      lastCheckupDate: getLatestCompletedCheckupDate(animal.id, data),
      scheduledToday: scheduledTodayAnimalIds.has(animal.id),
    }))
  }, [data, assignedAnimals, scheduledTodayAnimalIds])

  const underTreatmentCount = useMemo(
    () => enrichedAnimals.filter((item) => item.healthStatus === 'On Treatment').length,
    [enrichedAnimals],
  )

  const needsAttentionCount = useMemo(
    () => enrichedAnimals.filter((item) => item.healthStatus === 'Needs Checkup').length,
    [enrichedAnimals],
  )

  const speciesOptions = useMemo(() => {
    const unique = Array.from(new Set(assignedAnimals.map((a) => a.species)))
    return unique.sort((a, b) => a.localeCompare(b))
  }, [assignedAnimals])

  const filteredAnimals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return enrichedAnimals.filter(({ animal, healthStatus, scheduledToday }) => {
      if (activeCardMode === 'scheduled-today' && !scheduledToday) {
        return false
      }
      if (q) {
        const matches =
          animal.id.toLowerCase().includes(q) ||
          animal.name.toLowerCase().includes(q) ||
          animal.species.toLowerCase().includes(q)
        if (!matches) return false
      }
      if (speciesFilter !== 'All' && animal.species !== speciesFilter) return false
      if (statusFilter !== 'All' && healthStatus !== statusFilter) return false
      return true
    })
  }, [enrichedAnimals, activeCardMode, searchQuery, speciesFilter, statusFilter])

  const filterKey = `${filterParam ?? ''}|${searchQuery}|${speciesFilter}|${statusFilter}`
  const currentPage = pageState.key === filterKey ? pageState.page : 1
  const setCurrentPage = (updater: number | ((prev: number) => number)) => {
    setPageState((prev) => {
      const base = prev.key === filterKey ? prev.page : 1
      const next = typeof updater === 'function' ? updater(base) : updater
      return { key: filterKey, page: next }
    })
  }

  const totalPages = Math.max(1, Math.ceil(filteredAnimals.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedAnimals = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredAnimals.slice(start, start + PAGE_SIZE)
  }, [filteredAnimals, safePage])

  const showingStart = filteredAnimals.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const showingEnd = Math.min(safePage * PAGE_SIZE, filteredAnimals.length)

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    speciesFilter !== 'All' ||
    statusFilter !== 'All' ||
    activeCardMode !== 'all'

  const resetAllFilters = () => {
    setSearchQuery('')
    setSpeciesFilter('All')
    setStatusOverride({ param: null, value: 'All' })
    setPageState({ key: '|||All', page: 1 })
    if (filterParam) {
      const next = new URLSearchParams(searchParams)
      next.delete('filter')
      setSearchParams(next, { replace: true })
    }
  }

  return (
    <VetLayout onSelectAnimal={(id) => setSelectedAnimalId(id)}>
      {/* Page Header (No duplicate search bar here — single search bar sits above the table) */}
      <header className="flex items-start justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <PawPrint className="w-6 h-6 sm:w-7 sm:h-7 text-[#116B34] shrink-0" />
            <h1 className="font-sora text-2xl sm:text-[26px] font-extrabold tracking-tight text-stone-900">
              Animals
            </h1>
          </div>
          <p className="text-sm text-stone-500 mt-1">
            View and manage the animals assigned to your care.
          </p>
        </div>

        <div className="hidden lg:flex items-center shrink-0">
          <VetHeaderActions onSelectAnimal={(id) => setSelectedAnimalId(id)} />
        </div>
      </header>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mb-5 bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="font-sora text-sm font-bold text-rose-900">
              Unable to load animal records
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

      {/* Loading State */}
      {loading && !data ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading animals">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 bg-white rounded-2xl border border-stone-200/80 p-4 animate-pulse"
              >
                <div className="h-3.5 w-24 bg-stone-100 rounded mb-3" />
                <div className="h-7 w-12 bg-stone-200 rounded" />
              </div>
            ))}
          </div>
          <div className="h-80 bg-white rounded-2xl border border-stone-200/80 animate-pulse" />
        </div>
      ) : (
        data && (
          <>
            {/* 4 Clickable Summary Cards */}
            <section
              aria-label="Assigned animals clinical summary"
              className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-5"
            >
              {/* 1. Assigned Animals */}
              <Link
                to="/vet/animals"
                onClick={() => {
                  setSearchQuery('')
                  setSpeciesFilter('All')
                  setStatusOverride({ param: null, value: 'All' })
                }}
                className={`relative overflow-hidden bg-gradient-to-br from-white via-white to-[#E9F6EC] rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md ${
                  activeCardMode === 'all' && statusFilter === 'All'
                    ? 'border-emerald-300/90 ring-1 ring-emerald-200/70'
                    : 'border-stone-200/75 hover:border-emerald-300'
                }`}
              >
                <AssignedCardBackdrop />
                <div className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#E3F3E7] text-[#116B34] flex items-center justify-center shrink-0">
                  <PawPrint className="w-5 h-5" />
                </div>
                <div className="relative z-10 min-w-0">
                  <p className="text-xs sm:text-[13px] font-semibold text-stone-700 truncate">
                    Assigned Animals
                  </p>
                  <p className="font-sora text-2xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight mt-0.5">
                    {assignedAnimals.length}
                  </p>
                </div>
              </Link>

              {/* 2. Scheduled Today */}
              <Link
                to="/vet/animals?filter=scheduled-today"
                onClick={() => setStatusOverride({ param: 'scheduled-today', value: 'All' })}
                className={`bg-gradient-to-br from-white via-white to-[#EDF6FD] rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md ${
                  activeCardMode === 'scheduled-today'
                    ? 'border-sky-300 ring-1 ring-sky-200/80'
                    : 'border-stone-200/75 hover:border-sky-300'
                }`}
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#E3F1FD] text-[#1A73C7] flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-semibold text-stone-700 truncate">
                    Scheduled Today
                  </p>
                  <p className="font-sora text-2xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight mt-0.5">
                    {scheduledTodayAnimalIds.size}
                  </p>
                </div>
              </Link>

              {/* 3. Under Treatment */}
              <Link
                to="/vet/animals?filter=treatment"
                className={`bg-gradient-to-br from-white via-white to-[#FDF8EC] rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md ${
                  activeCardMode === 'treatment' || statusFilter === 'On Treatment'
                    ? 'border-amber-300 ring-1 ring-amber-200/80'
                    : 'border-stone-200/75 hover:border-amber-300'
                }`}
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FBF0D6] text-[#D2921B] flex items-center justify-center shrink-0">
                  <BriefcaseMedical className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-semibold text-stone-700 truncate">
                    Under Treatment
                  </p>
                  <p className="font-sora text-2xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight mt-0.5">
                    {underTreatmentCount}
                  </p>
                </div>
              </Link>

              {/* 4. Needs Attention */}
              <Link
                to="/vet/animals?filter=attention"
                className={`bg-gradient-to-br from-white via-white to-[#FDF0F0] rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md ${
                  activeCardMode === 'attention' || statusFilter === 'Needs Checkup'
                    ? 'border-rose-300 ring-1 ring-rose-200/80'
                    : 'border-stone-200/75 hover:border-rose-300'
                }`}
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FCE5E5] text-[#D12E2E] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-semibold text-stone-700 truncate">
                    Needs Attention
                  </p>
                  <p className="font-sora text-2xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight mt-0.5">
                    {needsAttentionCount}
                  </p>
                </div>
              </Link>
            </section>

            {/* Single Search Bar + Species & Health Status Dropdowns */}
            <div className="flex flex-col md:flex-row md:items-center gap-2.5 sm:gap-3 mb-4">
              {/* Single Search Bar */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search animal (ID or name)..."
                  aria-label="Search animal by ID or name"
                  className="w-full pl-10 pr-9 py-2.5 rounded-full bg-white border border-stone-200/90 text-sm text-stone-900 placeholder-stone-400 shadow-2xs focus:outline-none focus:border-[#116B34] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setCurrentPage(1)
                    }}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Dropdowns */}
              <div className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3 shrink-0">
                {/* Species Filter */}
                <div className="relative">
                  <select
                    aria-label="Filter by species"
                    value={speciesFilter}
                    onChange={(e) => {
                      setSpeciesFilter(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="w-full md:w-48 appearance-none pl-4 pr-9 py-2.5 rounded-full bg-white border border-stone-200/90 text-xs sm:text-sm font-medium text-stone-800 shadow-2xs hover:border-stone-300 focus:outline-none focus:border-[#116B34] cursor-pointer transition-colors"
                  >
                    <option value="All">Species: All</option>
                    {speciesOptions.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Health Status Filter */}
                <div className="relative">
                  <select
                    aria-label="Filter by health status"
                    value={statusFilter}
                    onChange={(e) => {
                      const nextVal = e.target.value as VetHealthStatus | 'All'
                      setStatusFilter(nextVal)
                      if (filterParam) {
                        const nextParams = new URLSearchParams(searchParams)
                        nextParams.delete('filter')
                        setSearchParams(nextParams, { replace: true })
                      }
                    }}
                    className="w-full md:w-52 appearance-none pl-4 pr-9 py-2.5 rounded-full bg-white border border-stone-200/90 text-xs sm:text-sm font-medium text-stone-800 shadow-2xs hover:border-stone-300 focus:outline-none focus:border-[#116B34] cursor-pointer transition-colors"
                  >
                    <option value="All">Health Status: All</option>
                    {HEALTH_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Active Card Filter Indicator (e.g., Scheduled Today) */}
            {activeCardMode === 'scheduled-today' && (
              <div className="flex items-center justify-between gap-2 mb-3.5 px-4 py-2 rounded-xl bg-[#EDF6FD] border border-sky-200/70 text-xs">
                <span className="font-medium text-sky-900">
                  Showing assigned animals scheduled today ({filteredAnimals.length})
                </span>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-semibold text-[#116B34] hover:underline whitespace-nowrap"
                >
                  Show all assigned
                </button>
              </div>
            )}

            {/* Desktop Table Container */}
            <section
              aria-label="Assigned animals table"
              className="hidden md:block bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#EAF4ED]/80 border-b border-stone-200/70 text-[13px] font-bold text-stone-800">
                      <th className="py-3.5 px-6">Animal</th>
                      <th className="py-3.5 px-5">Species</th>
                      <th className="py-3.5 px-5 text-center">Health Status</th>
                      <th className="py-3.5 px-5">Last Checkup</th>
                      <th className="py-3.5 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {paginatedAnimals.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-14 px-6 text-center">
                          <p className="text-sm font-medium text-stone-500">
                            {hasActiveFilters
                              ? 'No assigned animals match your current search or filters.'
                              : 'No animals are currently assigned to your care.'}
                          </p>
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetAllFilters}
                              className="mt-3 px-4 py-2 rounded-full border border-stone-200 text-xs font-semibold text-[#116B34] hover:bg-[#EFF7F0]"
                            >
                              Clear Filters
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      paginatedAnimals.map(({ animal, healthStatus, lastCheckupDate }) => (
                        <tr
                          key={animal.id}
                          className="hover:bg-stone-50/75 transition-colors"
                        >
                          {/* 1. Animal (Photo, ID, Name) */}
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-3.5">
                              <AnimalTablePhoto src={animal.image} name={animal.name} />
                              <span className="font-sora font-bold text-stone-900 whitespace-nowrap">
                                {animal.id} {animal.name}
                              </span>
                            </div>
                          </td>

                          {/* 2. Species */}
                          <td className="py-3.5 px-5 text-stone-700 font-medium">
                            {animal.species}
                          </td>

                          {/* 3. Health Status (Simple text badge only — no icons/dots) */}
                          <td className="py-3.5 px-5 text-center">
                            <span
                              className={`inline-flex items-center justify-center min-w-[124px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${healthStatusBadgeStyles[healthStatus]}`}
                            >
                              {healthStatus}
                            </span>
                          </td>

                          {/* 4. Last Checkup */}
                          <td className="py-3.5 px-5">
                            <div className="inline-flex items-center gap-2 text-stone-700 text-xs sm:text-sm font-medium whitespace-nowrap tabular-nums">
                              <Calendar className="w-4 h-4 text-stone-500 shrink-0" />
                              <span>
                                {lastCheckupDate
                                  ? formatCheckupDate(lastCheckupDate)
                                  : 'No checkups yet'}
                              </span>
                            </div>
                          </td>

                          {/* 5. Action */}
                          <td className="py-3.5 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedAnimalId(animal.id)}
                              className="inline-flex items-center justify-center px-4 py-1.5 rounded-full border border-[#116B34]/65 text-[#116B34] hover:bg-[#EFF7F0] text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Desktop Pagination Footer */}
              {filteredAnimals.length > PAGE_SIZE && (
                <div className="px-6 py-4 border-t border-stone-100 flex items-center justify-between gap-4">
                  <p className="text-xs font-medium text-stone-500 tabular-nums">
                    Showing {showingStart}–{showingEnd} of {filteredAnimals.length} animals
                  </p>

                  <nav aria-label="Animals pagination" className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      aria-label="Previous page"
                      className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        aria-label={`Page ${page}`}
                        aria-current={safePage === page ? 'page' : undefined}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          safePage === page
                            ? 'bg-[#116B34] text-white shadow-2xs'
                            : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      aria-label="Next page"
                      className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </nav>
                </div>
              )}
            </section>

            {/* Mobile Responsive Card List */}
            <section aria-label="Assigned animals list" className="md:hidden space-y-2.5">
              {paginatedAnimals.length === 0 ? (
                <div className="bg-white rounded-2xl border border-stone-200/75 py-12 px-4 text-center">
                  <p className="text-sm font-medium text-stone-500">
                    {hasActiveFilters
                      ? 'No assigned animals match your search or filters.'
                      : 'No animals are currently assigned to your care.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="mt-3 px-4 py-2 rounded-full border border-stone-200 text-xs font-semibold text-[#116B34] hover:bg-[#EFF7F0]"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                paginatedAnimals.map(({ animal, healthStatus, lastCheckupDate }) => (
                  <div
                    key={animal.id}
                    className="bg-white rounded-2xl border border-stone-200/75 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <AnimalTablePhoto src={animal.image} name={animal.name} />
                        <div className="min-w-0">
                          <p className="font-sora text-sm font-bold text-stone-900 truncate">
                            {animal.id} {animal.name}
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            {animal.species}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${healthStatusBadgeStyles[healthStatus]}`}
                      >
                        {healthStatus}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
                      <div className="inline-flex items-center gap-1.5 text-xs text-stone-600 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>
                          {lastCheckupDate
                            ? formatCheckupDate(lastCheckupDate)
                            : 'No checkups yet'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedAnimalId(animal.id)}
                        className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full border border-[#116B34]/65 text-[#116B34] hover:bg-[#EFF7F0] text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))
              )}

              {/* Mobile Pagination Footer */}
              {filteredAnimals.length > PAGE_SIZE && (
                <div className="pt-2 flex items-center justify-between gap-2 px-1">
                  <span className="text-xs text-stone-500 tabular-nums">
                    Showing {showingStart}–{showingEnd} of {filteredAnimals.length} animals
                  </span>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={safePage <= 1}
                        aria-label="Previous page"
                        className="w-9 h-9 rounded-lg border border-stone-200 bg-white text-stone-600 disabled:opacity-40 flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          aria-label={`Page ${page}`}
                          aria-current={safePage === page ? 'page' : undefined}
                          className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums ${
                            safePage === page
                              ? 'bg-[#116B34] text-white'
                              : 'bg-white border border-stone-200 text-stone-700'
                          }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safePage >= totalPages}
                        aria-label="Next page"
                        className="w-9 h-9 rounded-lg border border-stone-200 bg-white text-stone-600 disabled:opacity-40 flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </>
        )
      )}

      {/* Existing Animal Clinical Profile Drawer */}
      <AnimalClinicalDrawer
        animalId={selectedAnimalId}
        onClose={() => setSelectedAnimalId(null)}
        onNewExamination={(animalId, caseId) => {
          setSelectedAnimalId(null)
          setExamModalState({ open: true, animalId, caseId })
        }}
      />

      {/* Existing New Examination Modal */}
      <NewExaminationModal
        isOpen={examModalState.open}
        initialAnimalId={examModalState.animalId}
        initialCaseId={examModalState.caseId}
        onClose={() => setExamModalState({ open: false })}
      />
    </VetLayout>
  )
}
