import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ClipboardCheck,
  Calendar,
  Stethoscope,
  Search,
  Check,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  Loader2,
  PawPrint,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  api,
  type AnimalRecord,
  type UserRecord,
  type CheckupRequestRecord,
  type CheckupRequestStatus,
} from '../../lib/api'
import { generateCheckupRequestId } from '../../lib/idGenerator'

const requestStatusStyles: Record<
  CheckupRequestStatus,
  { badge: string; dot: string }
> = {
  Pending: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/60',
    dot: 'bg-amber-500',
  },
  Approved: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    dot: 'bg-sky-600',
  },
  Completed: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  Declined: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
}

function getTodayDateString(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().split('T')[0]
}

export default function ApprovalRequest() {
  const [animals, setAnimals] = useState<AnimalRecord[]>([])
  const [veterinarians, setVeterinarians] = useState<UserRecord[]>([])
  const [requests, setRequests] = useState<CheckupRequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Request builder state
  const [selectedVetId, setSelectedVetId] = useState('')
  const [scheduledDate, setScheduledDate] = useState(() => getTodayDateString(1))
  const [selectedAnimalIds, setSelectedAnimalIds] = useState<string[]>([])
  const [animalSearch, setAnimalSearch] = useState('')
  const [needsCheckupOnly, setNeedsCheckupOnly] = useState(false)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)

  // Requests queue filter
  const [statusTab, setStatusTab] = useState<'All' | CheckupRequestStatus>('All')

  const fetchAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const [animalsData, usersData, requestsData] = await Promise.all([
        api.getAnimals(),
        api.getUsers(),
        api.getCheckupRequests(),
      ])

      const activeAnimals = animalsData.filter((a) => !a.archived)
      const activeVets = usersData.filter(
        (u) => u.role === 'Veterinarian' && u.status === 'Active',
      )

      setAnimals(activeAnimals)
      setVeterinarians(activeVets)
      setRequests(requestsData)

      if (activeVets.length > 0 && !selectedVetId) {
        setSelectedVetId(activeVets[0].user_id)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load checkup request data from database.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
  }, [])

  // Filtered animals for checkbox list
  const visibleAnimals = useMemo(() => {
    return animals.filter((animal) => {
      if (needsCheckupOnly && animal.status !== 'Needs Checkup') return false

      const q = animalSearch.trim().toLowerCase()
      if (q) {
        const matches =
          animal.name.toLowerCase().includes(q) ||
          animal.id.toLowerCase().includes(q) ||
          animal.species.toLowerCase().includes(q) ||
          (animal.enclosure_id && animal.enclosure_id.toLowerCase().includes(q))
        if (!matches) return false
      }
      return true
    })
  }, [animals, animalSearch, needsCheckupOnly])

  const toggleAnimalSelection = (id: string) => {
    setSelectedAnimalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const allVisibleSelected =
    visibleAnimals.length > 0 &&
    visibleAnimals.every((a) => selectedAnimalIds.includes(a.id))

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleAnimals.map((a) => a.id))
      setSelectedAnimalIds((prev) => prev.filter((id) => !visibleSet.has(id)))
    } else {
      const combined = new Set([
        ...selectedAnimalIds,
        ...visibleAnimals.map((a) => a.id),
      ])
      setSelectedAnimalIds(Array.from(combined))
    }
  }

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    setSubmitSuccess(null)

    const vet = veterinarians.find((v) => v.user_id === selectedVetId)
    if (!vet) {
      setSubmitError('Please select an active Veterinarian.')
      return
    }
    if (!scheduledDate) {
      setSubmitError('Please select a checkup date.')
      return
    }
    if (selectedAnimalIds.length === 0) {
      setSubmitError('Please select at least one animal using the checkboxes.')
      return
    }

    setSubmitting(true)
    try {
      const selectedRecords = animals.filter((a) =>
        selectedAnimalIds.includes(a.id),
      )
      const requestId = generateCheckupRequestId(requests)

      const created = await api.createCheckupRequest({
        id: requestId,
        veterinarian_id: vet.user_id,
        veterinarian_name: `Dr. ${vet.first_name} ${vet.last_name}`,
        scheduled_date: scheduledDate,
        animal_ids: selectedRecords.map((a) => a.id),
        animals_summary: selectedRecords.map((a) => ({
          id: a.id,
          name: a.name,
          species: a.species,
          enclosure_id: a.enclosure_id,
          status: a.status,
        })),
        notes: notes.trim(),
      })

      setRequests((prev) => [created, ...prev])
      setSelectedAnimalIds([])
      setNotes('')
      setSubmitSuccess(
        `Checkup request ${created.id} sent to Dr. ${vet.first_name} ${vet.last_name} for ${scheduledDate}.`,
      )
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit checkup request.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  // KPI counts
  const totalRequests = requests.length
  const pendingCount = requests.filter((r) => r.status === 'Pending').length
  const approvedCount = requests.filter((r) => r.status === 'Approved').length
  const completedCount = requests.filter((r) => r.status === 'Completed').length

  const filteredRequests = useMemo(() => {
    if (statusTab === 'All') return requests
    return requests.filter((r) => r.status === statusTab)
  }, [requests, statusTab])

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Approval Request
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Schedule veterinary checkups by selecting a veterinarian, target date, and animal records.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          title="Refresh from database"
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Database error notice */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-start gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Database connection notice</p>
            <p className="text-amber-800/90 mt-0.5">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchAll}
            className="px-3 py-1 rounded-lg bg-amber-900/10 hover:bg-amber-900/20 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Request metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Requests
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {totalRequests}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">All checkup schedules</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Pending Approval
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {pendingCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Awaiting vet confirmation</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Approved
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {approvedCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Confirmed checkup dates</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Completed
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {completedCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Finished examinations</p>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT 7 cols: Schedule Checkup Request Form */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100">
            <h2 className="font-sora text-base font-bold text-stone-900">
              New Veterinary Checkup Request
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Choose a veterinarian, pick a date, and check all animals to be examined.
            </p>
          </div>

          <form onSubmit={handleSubmitRequest} className="p-6 space-y-5">
            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{submitSuccess}</span>
              </div>
            )}

            {/* Veterinarian & Date Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Assign Veterinarian *
                </label>
                <div className="relative">
                  <Stethoscope className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    required
                    value={selectedVetId}
                    onChange={(e) => setSelectedVetId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {veterinarians.length === 0 ? (
                      <option value="">No active veterinarians found</option>
                    ) : (
                      veterinarians.map((vet) => (
                        <option key={vet.user_id} value={vet.user_id}>
                          Dr. {vet.first_name} {vet.last_name} ({vet.user_id})
                        </option>
                      ))
                    )}
                  </select>
                </div>
                {veterinarians.length === 0 && !loading && (
                  <p className="text-[11px] text-amber-700 mt-1.5">
                    No active Veterinarians registered.{' '}
                    <Link
                      to="/admin/users"
                      className="underline font-semibold hover:text-amber-900"
                    >
                      Add one in User Management
                    </Link>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Checkup Date *
                </label>
                <input
                  type="date"
                  required
                  min={getTodayDateString(0)}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-green-900"
                />
                <div className="flex items-center gap-1.5 mt-1.5">
                  {[
                    { label: 'Today', days: 0 },
                    { label: 'Tomorrow', days: 1 },
                    { label: 'In 3 Days', days: 3 },
                    { label: 'Next Week', days: 7 },
                  ].map((chip) => {
                    const chipDate = getTodayDateString(chip.days)
                    const active = scheduledDate === chipDate
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => setScheduledDate(chipDate)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-green-950 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {chip.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Animal Records Checkbox Selector */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Select Animals for Checkup *{' '}
                  <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold tabular-nums">
                    {selectedAnimalIds.length} selected
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNeedsCheckupOnly((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      needsCheckupOnly
                        ? 'bg-orange-50 text-orange-800 border-orange-200'
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Needs Checkup Only
                  </button>
                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    {allVisibleSelected ? 'Unselect All' : 'Select All'}
                  </button>
                </div>
              </div>

              {/* Search inside animal checkboxes */}
              <div className="relative mb-2.5">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={animalSearch}
                  onChange={(e) => setAnimalSearch(e.target.value)}
                  placeholder="Filter animals by ID, name, species, or enclosure..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900"
                />
              </div>

              {/* Checkbox List */}
              <div className="border border-stone-200 rounded-xl divide-y divide-stone-100 max-h-72 overflow-y-auto bg-white">
                {loading ? (
                  <div className="py-10 text-center text-sm text-stone-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                    Loading animal records...
                  </div>
                ) : visibleAnimals.length === 0 ? (
                  <div className="py-10 text-center text-sm text-stone-400">
                    <PawPrint className="w-5 h-5 mx-auto mb-1.5 opacity-50" />
                    No matching animal records found.
                  </div>
                ) : (
                  visibleAnimals.map((animal) => {
                    const checked = selectedAnimalIds.includes(animal.id)
                    return (
                      <label
                        key={animal.id}
                        className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors ${
                          checked ? 'bg-emerald-50/50' : 'hover:bg-stone-50/80'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAnimalSelection(animal.id)}
                            className="sr-only"
                          />
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-green-950 border-green-950 text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-stone-900 truncate">
                                {animal.name}
                              </span>
                              <span className="text-[11px] font-mono font-semibold text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded">
                                {animal.id}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 truncate">
                              {animal.species} ·{' '}
                              {animal.enclosure_id
                                ? `Enclosure ${animal.enclosure_id}`
                                : 'Not Assigned'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                            animal.status === 'Needs Checkup'
                              ? 'bg-orange-50 text-orange-800 border border-orange-200/60'
                              : animal.status === 'Healthy'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/60'
                                : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {animal.status}
                        </span>
                      </label>
                    )
                  })
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Clinical Notes / Reason for Checkup
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Routine intake wellness check, weight assessment, or specific symptoms observed..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm resize-none focus:outline-none focus:border-green-900"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-4 border-t border-stone-100">
              <span className="text-xs text-stone-500 tabular-nums">
                {selectedAnimalIds.length} animal{selectedAnimalIds.length === 1 ? '' : 's'} queued
              </span>

              <button
                type="submit"
                disabled={submitting || veterinarians.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] disabled:opacity-50 transition-all"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {submitting ? 'Sending Request...' : 'Send Checkup Request'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT 5 cols: Submitted Requests Queue */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 flex flex-col gap-3">
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Scheduled Requests
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Track checkup requests sent to facility veterinarians.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Pending', 'Approved', 'Completed'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      statusTab === tab
                        ? 'bg-green-950 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="divide-y divide-stone-100 max-h-[640px] overflow-y-auto">
            {loading ? (
              <div className="py-12 px-6 text-center text-sm text-stone-400">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                Loading checkup requests...
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="py-12 px-6 text-center text-sm text-stone-400">
                No checkup requests in this view yet.
              </div>
            ) : (
              filteredRequests.map((req) => {
                const style =
                  requestStatusStyles[req.status] || requestStatusStyles.Pending
                const summary = req.animals_summary || []

                return (
                  <div key={req.id} className="p-5 hover:bg-stone-50/50 transition-colors">
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                            {req.id}
                          </span>
                          <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            {req.scheduled_date}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-stone-900 mt-1.5">
                          {req.veterinarian_name}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${style.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {req.status}
                      </span>
                    </div>

                    {req.notes && (
                      <p className="text-xs text-stone-600 mb-3 leading-relaxed">
                        {req.notes}
                      </p>
                    )}

                    {/* Selected Animals Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {summary.length > 0
                        ? summary.map((a) => (
                            <span
                              key={a.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-[11px] font-medium text-stone-700"
                            >
                              <span className="font-mono font-semibold text-stone-900">
                                {a.id}
                              </span>
                              <span>· {a.name}</span>
                            </span>
                          ))
                        : req.animal_ids.map((id) => (
                            <span
                              key={id}
                              className="px-2 py-0.5 rounded-md bg-stone-100 font-mono text-[11px] font-semibold text-stone-800"
                            >
                              {id}
                            </span>
                          ))}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
