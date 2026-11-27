import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  ChevronRight,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from 'lucide-react'
import VetLayout from '../../components/layout/VetLayout'
import AnimalClinicalDrawer from '../../components/vet/AnimalClinicalDrawer'
import NewExaminationModal from '../../components/vet/NewExaminationModal'
import { VetHeaderActions } from '../../components/vet/VetHeaderControls'
import {
  AnimalAvatar,
  PriorityBadge,
} from '../../components/vet/VetSharedUI'
import { useVetData } from '../../context/VetDataContext'
import type { ExaminationRecord } from '../../types/veterinary'

function formatDateBadge(isoDate: string): { month: string; day: string } {
  const [yearStr, monthStr, dayStr] = isoDate.split('-')
  const date = new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr))
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase()
  return { month, day: String(date.getDate()) }
}

function splitTimeLines(timeLabel: string): { hourMin: string; meridiem: string } {
  const parts = timeLabel.trim().split(/\s+/)
  return {
    hourMin: parts[0] || timeLabel,
    meridiem: parts[1] || '',
  }
}

export default function VetDashboard() {
  const {
    data,
    loading,
    error,
    reload,
    summaryCounts,
    pendingObservations,
    assignedCheckups,
    todaysFollowUps,
    markObservationReviewed,
  } = useVetData()

  const [searchQuery, setSearchQuery] = useState('')
  const [showAllCheckups, setShowAllCheckups] = useState(false)
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null)
  const [examModalState, setExamModalState] = useState<{
    open: boolean
    animalId?: string | null
    caseId?: string | null
    existingExamination?: ExaminationRecord | null
  }>({ open: false })

  const normalizedQuery = searchQuery.trim().toLowerCase()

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

  const filteredObservations = useMemo(() => {
    if (!normalizedQuery) return pendingObservations.slice(0, 3)
    return pendingObservations.filter(
      ({ animal, observation }) =>
        animal.id.toLowerCase().includes(normalizedQuery) ||
        animal.name.toLowerCase().includes(normalizedQuery) ||
        animal.species.toLowerCase().includes(normalizedQuery) ||
        observation.concern.toLowerCase().includes(normalizedQuery),
    )
  }, [pendingObservations, normalizedQuery])

  const filteredCheckups = useMemo(() => {
    const base = normalizedQuery
      ? assignedCheckups.filter(
          ({ animal, examination }) =>
            animal.id.toLowerCase().includes(normalizedQuery) ||
            animal.name.toLowerCase().includes(normalizedQuery) ||
            animal.species.toLowerCase().includes(normalizedQuery) ||
            examination.examType.toLowerCase().includes(normalizedQuery),
        )
      : assignedCheckups

    return showAllCheckups || normalizedQuery ? base : base.slice(0, 3)
  }, [assignedCheckups, normalizedQuery, showAllCheckups])

  const filteredFollowUps = useMemo(() => {
    if (!normalizedQuery) return todaysFollowUps
    return todaysFollowUps.filter(
      ({ animal, followUp }) =>
        animal.id.toLowerCase().includes(normalizedQuery) ||
        animal.name.toLowerCase().includes(normalizedQuery) ||
        animal.species.toLowerCase().includes(normalizedQuery) ||
        followUp.reason.toLowerCase().includes(normalizedQuery),
    )
  }, [todaysFollowUps, normalizedQuery])

  return (
    <VetLayout onSelectAnimal={(id) => setSelectedAnimalId(id)}>
      {/* Top Page Header (Desktop + Mobile) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
        <div>
          <h1 className="font-sora text-2xl sm:text-[28px] font-extrabold tracking-tight text-stone-900">
            Veterinarian Dashboard
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Clinical overview, observations, checkups, and follow-ups.
          </p>
        </div>

        {/* Desktop Header Controls: Search + QR Scanner + Notifications + Profile */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 lg:flex-initial">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search animal (ID or name)..."
              aria-label="Search animal by ID or name"
              className="w-full lg:w-64 pl-9 pr-8 py-2.5 rounded-xl bg-white border border-stone-200/90 text-sm text-stone-900 placeholder-stone-400 shadow-2xs focus:outline-none focus:border-green-900 transition-colors"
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

          <div className="hidden lg:block">
            <VetHeaderActions onSelectAnimal={(id) => setSelectedAnimalId(id)} />
          </div>
        </div>
      </div>

      {/* Instant Registry Search Results Strip */}
      {normalizedQuery && (
        <section
          aria-label="Animal search results"
          className="mb-5 bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Animal Registry Matches ({matchingAnimals.length})
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-medium text-green-900 hover:underline"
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
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-stone-200/70 hover:border-green-900/40 hover:bg-emerald-50/40 text-left transition-colors"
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
        <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 bg-white rounded-2xl border border-stone-200/80 p-5 animate-pulse"
              >
                <div className="h-4 w-24 bg-stone-100 rounded mb-4" />
                <div className="h-7 w-12 bg-stone-200 rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-80 bg-white rounded-2xl border border-stone-200/80 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        data && (
          <>
            {/* Four Summary Cards (2x2 on mobile, 4-column strip on desktop) */}
            <section
              aria-label="Veterinary summary metrics"
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5"
            >
              {/* 1. Observation Reports */}
              <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-stone-800 leading-tight">
                    Observation Reports
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap pl-0 sm:pl-14">
                  <span className="font-sora text-2xl sm:text-3xl font-extrabold text-stone-900 tabular-nums">
                    {summaryCounts.observationReports}
                  </span>
                  {summaryCounts.newObservationsCount > 0 && (
                    <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                      +{summaryCounts.newObservationsCount} new
                    </span>
                  )}
                </div>
              </div>

              {/* 2. Assigned Checkups */}
              <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-stone-800 leading-tight">
                    Assigned Checkups
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap pl-0 sm:pl-14">
                  <span className="font-sora text-2xl sm:text-3xl font-extrabold text-stone-900 tabular-nums">
                    {summaryCounts.assignedCheckups}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                    This Week
                  </span>
                </div>
              </div>

              {/* 3. Follow-ups */}
              <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-stone-800 leading-tight">
                    Follow-ups
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap pl-0 sm:pl-14">
                  <span className="font-sora text-2xl sm:text-3xl font-extrabold text-stone-900 tabular-nums">
                    {summaryCounts.pendingFollowUps}
                  </span>
                  {summaryCounts.followUpsDueToday > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {summaryCounts.followUpsDueToday} due today
                    </span>
                  )}
                </div>
              </div>

              {/* 4. Under Treatment */}
              <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-stone-800 leading-tight">
                    Under Treatment
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap pl-0 sm:pl-14">
                  <span className="font-sora text-2xl sm:text-3xl font-extrabold text-stone-900 tabular-nums">
                    {summaryCounts.underTreatment}
                  </span>
                </div>
              </div>
            </section>

            {/* Main 3-Column Clinical Grid (Desktop 3 columns, Mobile stacked vertically) */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
              {/* Column 1: Observation Reports */}
              <section
                aria-label="Observation Reports"
                className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-sora text-[15px] font-bold text-stone-900 truncate">
                        Observation Reports
                      </h2>
                      <p className="text-xs text-stone-500 truncate">
                        Keeper observations for your review.
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/vet/animals?filter=attention"
                    className="text-xs font-semibold text-green-900 hover:text-green-700 whitespace-nowrap shrink-0 mt-1"
                  >
                    View All &rarr;
                  </Link>
                </div>

                {filteredObservations.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-stone-400">
                    {normalizedQuery
                      ? 'No observation reports match your search.'
                      : 'No pending keeper observation reports.'}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {filteredObservations.map(({ observation, animal }) => (
                      <button
                        key={observation.id}
                        type="button"
                        onClick={() => {
                          markObservationReviewed(observation.id)
                          setSelectedAnimalId(animal.id)
                        }}
                        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AnimalAvatar src={animal.image} name={animal.name} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-stone-900 truncate">
                              {animal.id} {animal.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">{animal.species}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <PriorityBadge priority={observation.priority} />
                          <ChevronRight className="w-4 h-4 text-stone-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Column 2: Assigned Checkups */}
              <section
                aria-label="Assigned Checkups"
                className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Stethoscope className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-sora text-[15px] font-bold text-stone-900 truncate">
                        Assigned Checkups
                      </h2>
                      <p className="text-xs text-stone-500 truncate">
                        Confirmed checkups scheduled for examination.
                      </p>
                    </div>
                  </div>

                  {assignedCheckups.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCheckups((prev) => !prev)}
                      className="text-xs font-semibold text-green-900 hover:text-green-700 whitespace-nowrap shrink-0 mt-1"
                    >
                      {showAllCheckups ? 'Show Less' : 'View All \u2192'}
                    </button>
                  )}
                </div>

                {filteredCheckups.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-stone-400">
                    {normalizedQuery
                      ? 'No assigned checkups match your search.'
                      : 'No pending checkups scheduled.'}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {filteredCheckups.map(({ examination, animal }) => {
                      const badge = formatDateBadge(examination.scheduledDate)
                      return (
                        <div key={examination.id} className="px-5 py-3.5">
                          <div className="flex items-start gap-3">
                            <div className="w-11 rounded-xl bg-stone-100/90 border border-stone-200/60 py-1.5 text-center shrink-0">
                              <span className="block text-[10px] font-bold tracking-wider text-stone-500 leading-none">
                                {badge.month}
                              </span>
                              <span className="block font-sora text-base font-extrabold text-stone-900 leading-tight mt-0.5 tabular-nums">
                                {badge.day}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedAnimalId(animal.id)}
                                className="w-full flex items-center justify-between gap-2 text-left group"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-stone-900 truncate group-hover:text-green-900">
                                    {animal.id} {animal.name}{' '}
                                    <span className="font-normal text-stone-500">
                                      ({animal.species})
                                    </span>
                                  </p>
                                  <p className="text-xs text-stone-500 truncate mt-0.5">
                                    {examination.examType} · {examination.scheduledTime}
                                  </p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setExamModalState({
                                    open: true,
                                    animalId: animal.id,
                                    caseId: examination.caseId,
                                    existingExamination: examination,
                                  })
                                }
                                className="w-full mt-2.5 py-2 px-3 rounded-lg bg-green-900 hover:bg-green-950 active:scale-[0.99] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                              >
                                <Stethoscope className="w-3.5 h-3.5" />
                                <span>
                                  {examination.status === 'In Progress'
                                    ? 'Continue Examination'
                                    : 'Start Examination'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Column 3: Today's Follow-ups */}
              <section
                aria-label="Today's Follow-ups"
                className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <CalendarCheck2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-sora text-[15px] font-bold text-stone-900 truncate">
                        Today&apos;s Follow-ups
                      </h2>
                      <p className="text-xs text-stone-500 truncate">
                        Reassessments based on prior examination or treatment.
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/vet/follow-ups"
                    className="text-xs font-semibold text-green-900 hover:text-green-700 whitespace-nowrap shrink-0 mt-1"
                  >
                    View Schedule &rarr;
                  </Link>
                </div>

                {filteredFollowUps.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-stone-400">
                    {normalizedQuery
                      ? 'No follow-ups today match your search.'
                      : 'No follow-up reassessments scheduled for today.'}
                  </div>
                ) : (
                  <div className="p-5">
                    <div className="relative space-y-3">
                      {filteredFollowUps.map(({ followUp, animal }, idx) => {
                        const isLast = idx === filteredFollowUps.length - 1
                        const { hourMin, meridiem } = splitTimeLines(followUp.dueTime)

                        return (
                          <div key={followUp.id} className="flex items-stretch gap-2.5">
                            {/* Time */}
                            <div className="w-11 shrink-0 pt-2 text-right leading-tight tabular-nums">
                              <span className="block text-xs font-semibold text-stone-700">
                                {hourMin}
                              </span>
                              {meridiem && (
                                <span className="block text-[10px] font-medium text-stone-400">
                                  {meridiem}
                                </span>
                              )}
                            </div>

                            {/* Timeline vertical track + dot */}
                            <div className="relative flex flex-col items-center pt-3.5 shrink-0">
                              <span className="w-2.5 h-2.5 rounded-full bg-green-900 z-10" />
                              {!isLast && (
                                <span className="w-0.5 flex-1 bg-emerald-200 mt-1 -mb-4" />
                              )}
                            </div>

                            {/* Soft Mint Follow-up Card */}
                            <button
                              type="button"
                              onClick={() => setSelectedAnimalId(animal.id)}
                              className="flex-1 min-w-0 text-left rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-100/90 px-3.5 py-2.5 transition-colors"
                            >
                              <p className="text-xs sm:text-[13px] font-bold text-stone-900 truncate">
                                {animal.id} {animal.name}{' '}
                                <span className="font-normal text-stone-600">
                                  ({animal.species})
                                </span>
                              </p>
                              <p className="text-xs text-stone-600 truncate mt-0.5">
                                {followUp.reason}
                              </p>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )
      )}

      {/* Animal Clinical Profile Drawer */}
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
