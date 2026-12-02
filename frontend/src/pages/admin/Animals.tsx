import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  PawPrint,
  Archive,
  ArchiveRestore,
  Plus,
  Search,
  ChevronDown,
  X,
  Dna,
  Mars,
  Venus,
  Upload,
  RefreshCw,
  AlertCircle,
  Loader2,
  Pencil,
  Stethoscope,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  api,
  type AnimalRecord,
  type AnimalStatus,
  type AnimalGender,
  type EnclosureRecord,
} from '../../lib/api'
import { generateAnimalId } from '../../lib/idGenerator'

const STATUS_OPTIONS: AnimalStatus[] = [
  'Needs Checkup',
  'Healthy',
  'Injured',
  'Under Observation',
  'Under Treatment',
  'Quarantine',
]

const DEFAULT_SPECIES = ['Bearded Dragon', 'Ball Python']

function loadStoredSpecies(): string[] {
  try {
    const raw = localStorage.getItem('feronia_custom_species')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return []
}

const statusStyles: Record<AnimalStatus, { badge: string; dot: string }> = {
  'Needs Checkup': {
    badge: 'bg-orange-50 text-orange-800 border-orange-200/60',
    dot: 'bg-orange-500',
  },
  Healthy: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  Injured: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
  'Under Observation': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/60',
    dot: 'bg-amber-600',
  },
  'Under Treatment': {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    dot: 'bg-sky-600',
  },
  Quarantine: {
    badge: 'bg-violet-50 text-violet-800 border-violet-200/60',
    dot: 'bg-violet-600',
  },
}

function AnimalAvatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false)

  if (failed || !src) {
    return (
      <div className="w-11 h-11 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center text-stone-500 font-sora font-bold text-sm shrink-0">
        {name.slice(0, 2).toUpperCase()}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-xl object-cover border border-stone-200/80 shrink-0 bg-stone-100"
    />
  )
}

export default function Animals() {
  const [animals, setAnimals] = useState<AnimalRecord[]>([])
  const [enclosures, setEnclosures] = useState<EnclosureRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('All')
  const [genderFilter, setGenderFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingAnimal, setEditingAnimal] = useState<AnimalRecord | null>(null)

  // Add / Edit Animal form state
  const [customSpecies, setCustomSpecies] = useState<string[]>(loadStoredSpecies)
  const [selectedSpeciesOption, setSelectedSpeciesOption] = useState<string>('Bearded Dragon')
  const [otherSpeciesInput, setOtherSpeciesInput] = useState<string>('')
  const [formCustomId, setFormCustomId] = useState('')
  const [idManuallyEdited, setIdManuallyEdited] = useState(false)
  const [formName, setFormName] = useState('')
  const [formMorph, setFormMorph] = useState('')
  const [formGender, setFormGender] = useState<AnimalGender>('Male')
  const [formWeight, setFormWeight] = useState('')
  const [formHeight, setFormHeight] = useState('')
  const [formEnclosureId, setFormEnclosureId] = useState('')
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoFile, setPhotoFile] = useState<{
    name: string
    base64: string
    type: string
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [animalsData, enclosuresData] = await Promise.all([
        api.getAnimals(),
        api.getEnclosures(),
      ])
      setAnimals(animalsData)
      setEnclosures(enclosuresData)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load records from database.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // All combined species options for the dropdown
  const speciesDropdownOptions = useMemo(() => {
    const set = new Set<string>([
      ...DEFAULT_SPECIES,
      ...customSpecies,
      ...animals.map((a) => a.species),
      ...enclosures.map((e) => e.species),
    ])
    const list = Array.from(set).filter(Boolean)
    list.sort((a, b) => a.localeCompare(b))
    return list
  }, [customSpecies, animals, enclosures])

  // Effective species name used for animal ID, enclosure matching, and saving
  const effectiveSpecies = useMemo(() => {
    if (selectedSpeciesOption === 'Others') {
      return otherSpeciesInput.trim()
    }
    return selectedSpeciesOption.trim()
  }, [selectedSpeciesOption, otherSpeciesInput])

  // Auto-generate Unique ID whenever species changes (unless manually overridden)
  useEffect(() => {
    if (idManuallyEdited) return
    const generated = generateAnimalId(effectiveSpecies, animals)
    setFormCustomId(generated)
  }, [effectiveSpecies, animals, idManuallyEdited])

  // Clear selected enclosure if species changes and enclosure no longer matches
  useEffect(() => {
    if (!formEnclosureId) return
    const match = enclosures.find((e) => e.id === formEnclosureId)
    if (
      !match ||
      match.species.trim().toLowerCase() !== effectiveSpecies.toLowerCase()
    ) {
      setFormEnclosureId('')
    }
  }, [effectiveSpecies, enclosures, formEnclosureId])

  // Enclosures available for the exact selected species
  const availableEnclosuresForSpecies = useMemo(() => {
    const target = effectiveSpecies.toLowerCase()
    if (!target) return []
    return enclosures.filter((enc) => {
      const matchesSpecies = enc.species.trim().toLowerCase() === target
      const isCurrentEnclosure = editingAnimal?.enclosure_id === enc.id
      const hasSpace = (enc.occupied ?? 0) < enc.capacity
      return matchesSpecies && (hasSpace || isCurrentEnclosure)
    })
  }, [enclosures, effectiveSpecies, editingAnimal])

  const activeAnimals = useMemo(
    () => animals.filter((a) => !a.archived),
    [animals],
  )

  const archivedCount = useMemo(
    () => animals.filter((a) => a.archived).length,
    [animals],
  )

  const speciesOptions = useMemo(() => {
    const unique = Array.from(new Set(animals.map((a) => a.species)))
    return unique.sort()
  }, [animals])

  // KPI metrics (based on active census)
  const totalCount = activeAnimals.length
  const maleCount = activeAnimals.filter((a) => a.gender === 'Male').length
  const femaleCount = activeAnimals.filter((a) => a.gender === 'Female').length
  const speciesCount = new Set(activeAnimals.map((a) => a.species)).size

  const filteredAnimals = useMemo(() => {
    return animals.filter((animal) => {
      if (Boolean(animal.archived) !== showArchived) return false

      const q = searchQuery.trim().toLowerCase()
      if (q) {
        const matchesSearch =
          animal.name.toLowerCase().includes(q) ||
          animal.id.toLowerCase().includes(q) ||
          animal.species.toLowerCase().includes(q) ||
          animal.species_type.toLowerCase().includes(q) ||
          (animal.morph && animal.morph.toLowerCase().includes(q)) ||
          (animal.enclosure_id && animal.enclosure_id.toLowerCase().includes(q))
        if (!matchesSearch) return false
      }

      if (speciesFilter !== 'All' && animal.species !== speciesFilter) return false
      if (genderFilter !== 'All' && animal.gender !== genderFilter) return false
      if (statusFilter !== 'All' && animal.status !== statusFilter) return false

      return true
    })
  }, [animals, showArchived, searchQuery, speciesFilter, genderFilter, statusFilter])

  const toggleArchive = async (animal: AnimalRecord) => {
    try {
      const updated = await api.toggleAnimalArchive(animal.id, !animal.archived)
      setAnimals((prev) =>
        prev.map((a) => (a.id === animal.id ? updated : a)),
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update archive state.',
      )
    }
  }

  const resetFilters = () => {
    setSearchQuery('')
    setSpeciesFilter('All')
    setGenderFilter('All')
    setStatusFilter('All')
  }

  const hasActiveFilters =
    searchQuery !== '' ||
    speciesFilter !== 'All' ||
    genderFilter !== 'All' ||
    statusFilter !== 'All'

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setPhotoPreview(result)
      setPhotoFile({
        name: file.name,
        base64: result,
        type: file.type || 'image/jpeg',
      })
    }
    reader.readAsDataURL(file)
  }

  const resetForm = () => {
    setEditingAnimal(null)
    setSelectedSpeciesOption(speciesDropdownOptions[0] || 'Bearded Dragon')
    setOtherSpeciesInput('')
    setFormCustomId('')
    setIdManuallyEdited(false)
    setFormName('')
    setFormMorph('')
    setFormGender('Male')
    setFormWeight('')
    setFormHeight('')
    setFormEnclosureId('')
    setPhotoPreview('')
    setPhotoFile(null)
    setSubmitError(null)
  }

  const openEditModal = (animal: AnimalRecord) => {
    setEditingAnimal(animal)
    setSelectedSpeciesOption(animal.species)
    setOtherSpeciesInput('')
    setFormCustomId(animal.id)
    setIdManuallyEdited(true)
    setFormName(animal.name)
    setFormMorph(animal.morph || '')
    setFormGender(animal.gender)
    setFormWeight(animal.weight || '')
    setFormHeight(animal.height || '')
    setFormEnclosureId(animal.enclosure_id || '')
    setPhotoPreview(animal.image_url || '')
    setPhotoFile(null)
    setSubmitError(null)
    setIsAddOpen(true)
  }

  const handleSaveAnimal = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetSpecies = effectiveSpecies
    if (!formName.trim() || !targetSpecies || !formCustomId.trim()) {
      setSubmitError('Please provide a name, valid specie, and unique ID.')
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      // If "Others" was chosen and a new specie was provided, save it to the dropdown and localStorage!
      if (selectedSpeciesOption === 'Others' && otherSpeciesInput.trim()) {
        const newSpec = otherSpeciesInput.trim()
        if (!customSpecies.includes(newSpec)) {
          const updated = [...customSpecies, newSpec]
          setCustomSpecies(updated)
          try {
            localStorage.setItem('feronia_custom_species', JSON.stringify(updated))
          } catch {}
        }
        setSelectedSpeciesOption(newSpec)
        setOtherSpeciesInput('')
      }

      let uploadedImageUrl = editingAnimal?.image_url || ''
      if (photoFile) {
        const res = await api.uploadPhoto(
          photoFile.name,
          photoFile.base64,
          photoFile.type,
        )
        uploadedImageUrl = res.url
      }

      if (editingAnimal) {
        const updated = await api.updateAnimal(editingAnimal.id, {
          name: formName.trim(),
          species: targetSpecies,
          species_type: editingAnimal.species_type || 'Wildlife',
          morph: formMorph.trim(),
          gender: formGender,
          weight: formWeight.trim(),
          height: formHeight.trim(),
          enclosure_id: formEnclosureId || null,
          image_url: uploadedImageUrl,
        })
        setAnimals((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a)),
        )
      } else {
        const created = await api.createAnimal({
          id: formCustomId.trim().toUpperCase(),
          name: formName.trim(),
          species: targetSpecies,
          species_type: 'Wildlife',
          morph: formMorph.trim(),
          gender: formGender,
          weight: formWeight.trim(),
          height: formHeight.trim(),
          enclosure_id: formEnclosureId || null,
          status: 'Needs Checkup',
          image_url: uploadedImageUrl,
        })
        setAnimals((prev) => [created, ...prev])
        setShowArchived(false)
      }

      // Refresh enclosures to reflect updated occupancy count
      api.getEnclosures().then(setEnclosures).catch(() => {})
      resetForm()
      setIsAddOpen(false)
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save animal record.',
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
            Animals
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Manage wildlife profiles, habitat assignments, and veterinary health status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            title="Refresh from database"
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-colors ${
              showArchived
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>{showArchived ? 'Active Records' : 'Archive'}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-xs tabular-nums ${
                showArchived
                  ? 'bg-white/15 text-white'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {archivedCount}
            </span>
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
            <span>Add New Animal</span>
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
            onClick={fetchData}
            className="px-3 py-1 rounded-lg bg-amber-900/10 hover:bg-amber-900/20 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Animal census metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Animals
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <PawPrint className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {totalCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              Active census
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">
            {activeAnimals.filter((a) => !a.enclosure_id).length} unassigned to enclosure
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Male
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Mars className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {maleCount}
            </span>
            <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums">
              {totalCount > 0 ? Math.round((maleCount / totalCount) * 100) : 0}%
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Of active facility animals</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Female
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
              <Venus className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {femaleCount}
            </span>
            <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums">
              {totalCount > 0 ? Math.round((femaleCount / totalCount) * 100) : 0}%
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Of active facility animals</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Species
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Dna className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {speciesCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              Tracked taxa
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Distinct species in care</p>
        </div>
      </section>

      {/* Animal Records List */}
      <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        {/* Toolbar: Search + Category Dropdowns */}
        <div className="p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, name, species, morph, or enclosure..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by species"
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer transition-colors"
              >
                <option value="All">Species: All</option>
                {speciesOptions.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by gender"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer transition-colors"
              >
                <option value="All">Gender: All</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Unknown">Unknown</option>
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer transition-colors"
              >
                <option value="All">Status: All</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-100 text-[11px] font-semibold uppercase tracking-wider text-stone-400 bg-stone-50/50">
                <th className="py-3.5 px-6">Animal</th>
                <th className="py-3.5 px-4">Species & Morph</th>
                <th className="py-3.5 px-4">Measurements</th>
                <th className="py-3.5 px-4">Enclosure</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-stone-400" />
                    Loading animal records from Supabase...
                  </td>
                </tr>
              ) : filteredAnimals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    {showArchived
                      ? 'No archived animal records match your filters.'
                      : 'No animal records found. Click "Add New Animal" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredAnimals.map((animal) => {
                  const style = statusStyles[animal.status] || statusStyles.Healthy
                  return (
                    <tr key={animal.id} className="hover:bg-stone-50/70 transition-colors">
                      {/* Image, Unique ID, Name */}
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5">
                          <AnimalAvatar src={animal.image_url} name={animal.name} />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-stone-900">
                                {animal.name}
                              </span>
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">
                                {animal.gender}
                              </span>
                            </div>
                            <span className="text-xs text-stone-400 font-mono">
                              {animal.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Species, Species Type & Morph */}
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-stone-900 block">
                          {animal.species}
                        </span>
                        <span className="text-xs text-stone-500">
                          {animal.species_type}
                          {animal.morph ? ` · ${animal.morph}` : ''}
                        </span>
                      </td>

                      {/* Weight & Height */}
                      <td className="py-3.5 px-4 text-xs text-stone-600 tabular-nums">
                        {animal.weight || animal.height ? (
                          <div className="space-y-0.5">
                            {animal.weight && <span className="block">Wt: {animal.weight}</span>}
                            {animal.height && <span className="block">Ht: {animal.height}</span>}
                          </div>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>

                      {/* Enclosure ID & Assignment state */}
                      <td className="py-3.5 px-4">
                        {animal.enclosure_id ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded-md">
                              {animal.enclosure_id}
                            </span>
                            <span className="text-xs font-medium text-emerald-700">
                              Assigned
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-stone-100 text-stone-500">
                            Not Assigned
                          </span>
                        )}
                      </td>

                      {/* Health Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                          {animal.status}
                        </span>
                      </td>

                      {/* Edit & Archive / Restore */}
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(animal)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleArchive(animal)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                          >
                            {animal.archived ? (
                              <>
                                <ArchiveRestore className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer count */}
        <div className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between text-xs text-stone-500">
          <span className="tabular-nums">
            Showing {filteredAnimals.length} {showArchived ? 'archived' : 'active'} record
            {filteredAnimals.length === 1 ? '' : 's'}
          </span>
          <span>Connected to Supabase</span>
        </div>
      </section>

      {/* Add New Animal Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsAddOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  {editingAnimal ? 'Edit Animal Record' : 'Add Animal Record'}
                </h2>
                <p className="text-xs text-stone-500">
                  {editingAnimal
                    ? `Updating details for ${editingAnimal.name} (${editingAnimal.id}).`
                    : 'Unique ID is auto-generated from the species initials (collision-safe).'}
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

            <form onSubmit={handleSaveAnimal} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                  {submitError}
                </div>
              )}

              {/* Photo Upload + Unique ID row */}
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                {/* Photo Upload */}
                <label className="group relative w-28 h-28 rounded-2xl border-2 border-dashed border-stone-300 hover:border-green-900 bg-stone-50 flex flex-col items-center justify-center cursor-pointer overflow-hidden shrink-0 transition-colors">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-stone-400 group-hover:text-green-900 mb-1" />
                      <span className="text-[11px] font-medium text-stone-500 text-center px-2">
                        Upload Photo
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>

                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Single Specie dropdown */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                      Specie *
                    </label>
                    <select
                      value={selectedSpeciesOption}
                      onChange={(e) => {
                        const val = e.target.value
                        setSelectedSpeciesOption(val)
                        if (val !== 'Others') {
                          setOtherSpeciesInput('')
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                    >
                      {speciesDropdownOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                      <option value="Others">Others (Enter new specie)...</option>
                    </select>

                    {selectedSpeciesOption === 'Others' && (
                      <div className="mt-2.5">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={otherSpeciesInput}
                          onChange={(e) => setOtherSpeciesInput(e.target.value)}
                          placeholder="Type new specie name..."
                          className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50/70 text-sm focus:bg-white focus:outline-none focus:border-green-900"
                        />
                        <p className="text-[11px] text-stone-400 mt-1">
                          This new specie will be saved to the dropdown list.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Unique ID (Auto-generated from species initials) */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                      Unique ID *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingAnimal)}
                      value={formCustomId}
                      onChange={(e) => {
                        setIdManuallyEdited(true)
                        setFormCustomId(e.target.value.toUpperCase())
                      }}
                      placeholder="e.g. BD-001"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 font-mono text-sm font-semibold text-stone-900 focus:bg-white focus:outline-none focus:border-green-900 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <p className="text-[11px] text-stone-400 mt-1">
                      {editingAnimal
                        ? 'Unique ID cannot be changed after creation'
                        : 'Auto-generated from specie initials (e.g. BD)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Name & Morph */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Draco"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Morph
                  </label>
                  <input
                    type="text"
                    value={formMorph}
                    onChange={(e) => setFormMorph(e.target.value)}
                    placeholder="e.g. Hypo Zero / Normal"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Gender & Assign Enclosure */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Gender *
                  </label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as AnimalGender)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Assign Enclosure
                  </label>
                  <select
                    value={formEnclosureId}
                    onChange={(e) => setFormEnclosureId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    <option value="">Not Assigned</option>
                    {availableEnclosuresForSpecies.map((enc) => (
                      <option key={enc.id} value={enc.id}>
                        {enc.id} · {enc.name} ({enc.occupied ?? 0}/{enc.capacity})
                      </option>
                    ))}
                  </select>
                  {effectiveSpecies && availableEnclosuresForSpecies.length === 0 && (
                    <p className="text-[11px] text-amber-700 mt-1.5">
                      No available enclosures for "{effectiveSpecies}".{' '}
                      <Link
                        to="/admin/enclosure"
                        className="underline font-semibold hover:text-amber-900"
                      >
                        Create one in Enclosures
                      </Link>
                    </p>
                  )}
                </div>
              </div>

              {/* Weight & Height */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Weight
                  </label>
                  <input
                    type="text"
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    placeholder="e.g. 420 g"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Height / Length
                  </label>
                  <input
                    type="text"
                    value={formHeight}
                    onChange={(e) => setFormHeight(e.target.value)}
                    placeholder="e.g. 45 cm"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Read-only Health Status notice (Veterinarian only) */}
              <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Stethoscope className="w-4 h-4 text-stone-500 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-stone-700">
                      Health Status:{' '}
                      <span className="text-stone-900">
                        {editingAnimal ? editingAnimal.status : 'Needs Checkup'}
                      </span>
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {editingAnimal
                        ? 'Health status can only be updated by a Veterinarian.'
                        : 'New animals default to Needs Checkup and can only be updated by a Veterinarian.'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-orange-50 text-orange-800 border border-orange-200/60 shrink-0">
                  {editingAnimal ? editingAnimal.status : 'Needs Checkup'}
                </span>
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
                      : editingAnimal
                        ? 'Update Animal Record'
                        : 'Save Animal Record'}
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
