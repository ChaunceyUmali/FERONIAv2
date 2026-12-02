import { useState, useEffect, useMemo } from 'react'
import {
  Trees,
  Plus,
  Search,
  ChevronDown,
  X,
  Thermometer,
  Droplets,
  Building2,
  Users,
  RefreshCw,
  AlertCircle,
  Loader2,
  Pencil,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import { api, type EnclosureRecord, type EnclosureStatus } from '../../lib/api'
import { generateEnclosureId } from '../../lib/idGenerator'

const ENCLOSURE_TYPES = [
  'Terrarium',
  'Aviary',
  'Open Habitat',
  'Aquatic Tank',
  'Quarantine Bay',
  'Breeding Rack',
]

const FACILITIES = [
  'Main Facility',
  'Reptile House',
  'Aviary Wing',
  'Quarantine Wing',
  'Breeding Center',
]

const ENCLOSURE_STATUSES: EnclosureStatus[] = [
  'Available',
  'Occupied',
  'Under Maintenance',
  'Full',
]

const enclosureStatusStyles: Record<EnclosureStatus, { badge: string; dot: string }> = {
  Available: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  Occupied: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    dot: 'bg-sky-600',
  },
  'Under Maintenance': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/60',
    dot: 'bg-amber-600',
  },
  Full: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
}

export default function Enclosure() {
  const [enclosures, setEnclosures] = useState<EnclosureRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [facilityFilter, setFacilityFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingEnclosure, setEditingEnclosure] = useState<EnclosureRecord | null>(null)

  // Form state
  const [formName, setFormName] = useState('')
  const [formType, setFormType] = useState(ENCLOSURE_TYPES[0])
  const [formFacility, setFormFacility] = useState(FACILITIES[0])
  const [formSpecies, setFormSpecies] = useState('')
  const [formId, setFormId] = useState('')
  const [idManuallyEdited, setIdManuallyEdited] = useState(false)
  const [formCapacity, setFormCapacity] = useState('4')
  const [formTemperature, setFormTemperature] = useState('')
  const [formHumidity, setFormHumidity] = useState('')
  const [formStatus, setFormStatus] = useState<EnclosureStatus>('Available')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const fetchEnclosures = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getEnclosures()
      setEnclosures(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load enclosures from database.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEnclosures()
  }, [])

  // Auto-generate Unique ID: e.g. Main Facility + Bearded Dragon -> MF-BD-001
  useEffect(() => {
    if (idManuallyEdited) return
    const generated = generateEnclosureId(formFacility, formSpecies, enclosures)
    setFormId(generated)
  }, [formFacility, formSpecies, enclosures, idManuallyEdited])

  const totalEnclosures = enclosures.length
  const totalCapacity = enclosures.reduce((sum, e) => sum + (e.capacity || 0), 0)
  const totalOccupied = enclosures.reduce((sum, e) => sum + (e.occupied || 0), 0)
  const activeFacilities = new Set(enclosures.map((e) => e.facility)).size

  const filteredEnclosures = useMemo(() => {
    return enclosures.filter((enc) => {
      const q = searchQuery.trim().toLowerCase()
      if (q) {
        const matches =
          enc.id.toLowerCase().includes(q) ||
          enc.name.toLowerCase().includes(q) ||
          enc.species.toLowerCase().includes(q) ||
          enc.facility.toLowerCase().includes(q) ||
          enc.type.toLowerCase().includes(q)
        if (!matches) return false
      }
      if (facilityFilter !== 'All' && enc.facility !== facilityFilter) return false
      if (typeFilter !== 'All' && enc.type !== typeFilter) return false
      return true
    })
  }, [enclosures, searchQuery, facilityFilter, typeFilter])

  const resetForm = () => {
    setEditingEnclosure(null)
    setFormName('')
    setFormType(ENCLOSURE_TYPES[0])
    setFormFacility(FACILITIES[0])
    setFormSpecies('')
    setFormId('')
    setIdManuallyEdited(false)
    setFormCapacity('4')
    setFormTemperature('')
    setFormHumidity('')
    setFormStatus('Available')
    setSubmitError(null)
  }

  const openEditModal = (enc: EnclosureRecord) => {
    setEditingEnclosure(enc)
    setFormName(enc.name)
    setFormType(enc.type)
    setFormFacility(enc.facility)
    setFormSpecies(enc.species)
    setFormId(enc.id)
    setIdManuallyEdited(true)
    setFormCapacity(String(enc.capacity))
    setFormTemperature(enc.temperature || '')
    setFormHumidity(enc.humidity || '')
    setFormStatus(enc.status || 'Available')
    setSubmitError(null)
    setIsAddOpen(true)
  }

  const handleSaveEnclosure = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formId.trim() || !formName.trim() || !formSpecies.trim()) return

    setSubmitting(true)
    setSubmitError(null)

    try {
      if (editingEnclosure) {
        const updated = await api.updateEnclosure(editingEnclosure.id, {
          name: formName.trim(),
          type: formType,
          facility: formFacility,
          species: formSpecies.trim(),
          capacity: Math.max(1, parseInt(formCapacity, 10) || 1),
          temperature: formTemperature.trim(),
          humidity: formHumidity.trim(),
          status: formStatus,
        })
        setEnclosures((prev) =>
          prev.map((enc) =>
            enc.id === updated.id ? { ...updated, occupied: enc.occupied } : enc,
          ),
        )
      } else {
        const created = await api.createEnclosure({
          id: formId.trim().toUpperCase(),
          name: formName.trim(),
          type: formType,
          facility: formFacility,
          species: formSpecies.trim(),
          capacity: Math.max(1, parseInt(formCapacity, 10) || 1),
          temperature: formTemperature.trim(),
          humidity: formHumidity.trim(),
          status: formStatus,
        })
        setEnclosures((prev) => [created, ...prev])
      }

      resetForm()
      setIsAddOpen(false)
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save enclosure.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Enclosure
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Configure habitats, capacity limits, climate readings, and species assignments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchEnclosures}
            disabled={loading}
            title="Refresh from database"
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              resetForm()
              setIsAddOpen(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Enclosure</span>
          </button>
        </div>
      </div>

      {/* Database connection error banner */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-start gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Database connection notice</p>
            <p className="text-amber-800/90 mt-0.5">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchEnclosures}
            className="px-3 py-1 rounded-lg bg-amber-900/10 hover:bg-amber-900/20 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Enclosure metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Enclosures
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Trees className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {totalEnclosures}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Registered habitat units</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Occupied Slots
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {totalOccupied}
              <span className="text-lg font-semibold text-stone-400">/{totalCapacity}</span>
            </span>
            <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums">
              {totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0}%
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Total animal capacity used</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Facilities
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {activeFacilities}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Active facility zones</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Available Slots
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Trees className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {Math.max(0, totalCapacity - totalOccupied)}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Open spaces for assignment</p>
        </div>
      </section>

      {/* Enclosures Table */}
      <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, name, species, or facility..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by facility"
                value={facilityFilter}
                onChange={(e) => setFacilityFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer"
              >
                <option value="All">Facility: All</option>
                {FACILITIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer"
              >
                <option value="All">Type: All</option>
                {ENCLOSURE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-100 text-[11px] font-semibold uppercase tracking-wider text-stone-400 bg-stone-50/50">
                <th className="py-3.5 px-6">Enclosure</th>
                <th className="py-3.5 px-4">Facility & Type</th>
                <th className="py-3.5 px-4">Assigned Species</th>
                <th className="py-3.5 px-4">Climate</th>
                <th className="py-3.5 px-4">Capacity</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-stone-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-stone-400" />
                    Loading enclosures from Supabase...
                  </td>
                </tr>
              ) : filteredEnclosures.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-stone-400">
                    No enclosures found. Click "Add Enclosure" to create one.
                  </td>
                </tr>
              ) : (
                filteredEnclosures.map((enc) => {
                  const occupied = enc.occupied ?? 0
                  const isFull = occupied >= enc.capacity
                  const currentStatus: EnclosureStatus =
                    enc.status in enclosureStatusStyles ? enc.status : 'Available'
                  const statusStyle = enclosureStatusStyles[currentStatus]
                  return (
                    <tr key={enc.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <span className="font-semibold text-stone-900 block">
                          {enc.name}
                        </span>
                        <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                          {enc.id}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-medium text-stone-900 block">
                          {enc.facility}
                        </span>
                        <span className="text-xs text-stone-500">{enc.type}</span>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-stone-800">
                        {enc.species}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 text-xs text-stone-600 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Thermometer className="w-3.5 h-3.5 text-amber-600" />
                            {enc.temperature || '—'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Droplets className="w-3.5 h-3.5 text-sky-600" />
                            {enc.humidity || '—'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                            isFull
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {occupied} / {enc.capacity}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusStyle.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {currentStatus}
                        </span>
                      </td>

                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(enc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between text-xs text-stone-500">
          <span className="tabular-nums">
            Showing {filteredEnclosures.length} enclosure{filteredEnclosures.length === 1 ? '' : 's'}
          </span>
          <span>Connected to Supabase</span>
        </div>
      </section>

      {/* Add Enclosure Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsAddOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  {editingEnclosure ? 'Edit Enclosure' : 'Add New Enclosure'}
                </h2>
                <p className="text-xs text-stone-500">
                  {editingEnclosure
                    ? `Updating details for ${editingEnclosure.name} (${editingEnclosure.id}).`
                    : 'Unique ID is generated from Facility + Species (e.g. MF-BD-001).'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEnclosure} className="p-6 space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                  {submitError}
                </div>
              )}

              {/* Facility & Species -> Drives Unique ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Facility *
                  </label>
                  <select
                    value={formFacility}
                    onChange={(e) => setFormFacility(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {FACILITIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Resident Species *
                  </label>
                  <input
                    type="text"
                    required
                    value={formSpecies}
                    onChange={(e) => setFormSpecies(e.target.value)}
                    placeholder="e.g. Bearded Dragon"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Unique ID & Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Unique ID *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingEnclosure)}
                    value={formId}
                    onChange={(e) => {
                      setIdManuallyEdited(true)
                      setFormId(e.target.value.toUpperCase())
                    }}
                    placeholder="e.g. MF-BD-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 font-mono text-sm font-semibold text-stone-900 focus:bg-white focus:outline-none focus:border-green-900 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Enclosure Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Desert Habitat A"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Type & Capacity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Enclosure Type *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {ENCLOSURE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Capacity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    placeholder="e.g. 4"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Temperature & Humidity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Temperature
                  </label>
                  <input
                    type="text"
                    value={formTemperature}
                    onChange={(e) => setFormTemperature(e.target.value)}
                    placeholder="e.g. 32°C"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Humidity
                  </label>
                  <input
                    type="text"
                    value={formHumidity}
                    onChange={(e) => setFormHumidity(e.target.value)}
                    placeholder="e.g. 35%"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Enclosure Status */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as EnclosureStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                >
                  {ENCLOSURE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {submitting
                      ? 'Saving...'
                      : editingEnclosure
                        ? 'Update Enclosure'
                        : 'Save Enclosure'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
