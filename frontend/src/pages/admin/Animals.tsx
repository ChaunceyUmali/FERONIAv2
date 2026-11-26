import { useState, useMemo } from 'react'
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
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'

export type AnimalStatus =
  | 'Healthy'
  | 'Injured'
  | 'Under Observation'
  | 'Under Treatment'
  | 'Quarantine'

export type AnimalGender = 'Male' | 'Female'

export interface AnimalRecord {
  id: string
  name: string
  species: string
  speciesType: string
  gender: AnimalGender
  enclosureId: string | null
  status: AnimalStatus
  image: string
  archived?: boolean
}

const initialAnimals: AnimalRecord[] = [
  {
    id: 'ANM-089',
    name: 'Haribon',
    species: 'Philippine Eagle',
    speciesType: 'Avian · Raptor',
    gender: 'Male',
    enclosureId: 'ENC-02',
    status: 'Healthy',
    image: 'https://images.unsplash.com/photo-1611689342806-0863700ce1e4?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-092',
    name: 'Kala',
    species: 'Reticulated Python',
    speciesType: 'Reptile · Constrictor',
    gender: 'Female',
    enclosureId: 'ENC-07',
    status: 'Under Observation',
    image: 'https://images.unsplash.com/photo-1531386151447-fd76ad50012f?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-095',
    name: 'Bantay',
    species: 'Visayan Spotted Deer',
    speciesType: 'Mammal · Cervid',
    gender: 'Male',
    enclosureId: 'ENC-01',
    status: 'Healthy',
    image: 'https://images.unsplash.com/photo-1484406566174-9da000fda645?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-101',
    name: 'Sari',
    species: 'Palawan Peacock-Pheasant',
    speciesType: 'Avian · Galliform',
    gender: 'Female',
    enclosureId: 'ENC-11',
    status: 'Quarantine',
    image: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-104',
    name: 'Tala',
    species: 'Philippine Tarsier',
    speciesType: 'Mammal · Primate',
    gender: 'Female',
    enclosureId: 'ENC-04',
    status: 'Under Treatment',
    image: 'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-108',
    name: 'Rajah',
    species: 'Clouded Monitor Lizard',
    speciesType: 'Reptile · Varanid',
    gender: 'Male',
    enclosureId: null,
    status: 'Injured',
    image: 'https://images.unsplash.com/photo-1504450874802-0ba2bcd9b5ae?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'ANM-112',
    name: 'Maya',
    species: 'Brahminy Kite',
    speciesType: 'Avian · Raptor',
    gender: 'Female',
    enclosureId: 'ENC-02',
    status: 'Healthy',
    image: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=160&q=80',
  },
]

const STATUS_OPTIONS: AnimalStatus[] = [
  'Healthy',
  'Injured',
  'Under Observation',
  'Under Treatment',
  'Quarantine',
]

const statusStyles: Record<AnimalStatus, { badge: string; dot: string }> = {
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
  const [animals, setAnimals] = useState<AnimalRecord[]>(initialAnimals)
  const [searchQuery, setSearchQuery] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('All')
  const [genderFilter, setGenderFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)

  // Add New Animal form state
  const [formName, setFormName] = useState('')
  const [formSpecies, setFormSpecies] = useState('')
  const [formSpeciesType, setFormSpeciesType] = useState('')
  const [formGender, setFormGender] = useState<AnimalGender>('Male')
  const [formEnclosureId, setFormEnclosureId] = useState('')
  const [formStatus, setFormStatus] = useState<AnimalStatus>('Healthy')
  const [formImage, setFormImage] = useState('')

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
          animal.speciesType.toLowerCase().includes(q) ||
          (animal.enclosureId && animal.enclosureId.toLowerCase().includes(q))
        if (!matchesSearch) return false
      }

      if (speciesFilter !== 'All' && animal.species !== speciesFilter) return false
      if (genderFilter !== 'All' && animal.gender !== genderFilter) return false
      if (statusFilter !== 'All' && animal.status !== statusFilter) return false

      return true
    })
  }, [animals, showArchived, searchQuery, speciesFilter, genderFilter, statusFilter])

  const toggleArchive = (id: string) => {
    setAnimals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, archived: !a.archived } : a)),
    )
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

  const handleAddAnimal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim() || !formSpecies.trim()) return

    const nextNum = 113 + animals.length
    const newRecord: AnimalRecord = {
      id: `ANM-${nextNum}`,
      name: formName.trim(),
      species: formSpecies.trim(),
      speciesType: formSpeciesType.trim() || 'Wildlife · General',
      gender: formGender,
      enclosureId: formEnclosureId.trim() ? formEnclosureId.trim().toUpperCase() : null,
      status: formStatus,
      image: formImage.trim(),
      archived: false,
    }

    setAnimals((prev) => [newRecord, ...prev])
    setFormName('')
    setFormSpecies('')
    setFormSpeciesType('')
    setFormGender('Male')
    setFormEnclosureId('')
    setFormStatus('Healthy')
    setFormImage('')
    setIsAddOpen(false)
    setShowArchived(false)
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
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Animal</span>
          </button>
        </div>
      </div>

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
            {activeAnimals.filter((a) => !a.enclosureId).length} unassigned to enclosure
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
          {/* Search Engine */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, name, species, or enclosure..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>

          {/* Categories Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Species Dropdown */}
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

            {/* Gender Dropdown */}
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
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Status Dropdown */}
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
                <th className="py-3.5 px-4">Species Type</th>
                <th className="py-3.5 px-4">Enclosure</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filteredAnimals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-6 text-center text-stone-400">
                    {showArchived
                      ? 'No archived animal records match your filters.'
                      : 'No active animal records match your filters.'}
                  </td>
                </tr>
              ) : (
                filteredAnimals.map((animal) => {
                  const style = statusStyles[animal.status]
                  return (
                    <tr
                      key={animal.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      {/* Image, Unique ID, Name */}
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5">
                          <AnimalAvatar src={animal.image} name={animal.name} />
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

                      {/* Species & Species Type */}
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-stone-900 block">
                          {animal.species}
                        </span>
                        <span className="text-xs text-stone-500">
                          {animal.speciesType}
                        </span>
                      </td>

                      {/* Enclosure ID & Assignment state */}
                      <td className="py-3.5 px-4">
                        {animal.enclosureId ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded-md">
                              {animal.enclosureId}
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

                      {/* Archive / Restore */}
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => toggleArchive(animal.id)}
                          title={animal.archived ? 'Restore record' : 'Archive record'}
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
          <span>FERONIA Wildlife Registry</span>
        </div>
      </section>

      {/* Add New Animal Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsAddOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  Add New Animal
                </h2>
                <p className="text-xs text-stone-500">
                  Register a new wildlife specimen into the facility census.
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

            <form onSubmit={handleAddAnimal} className="p-6 space-y-4">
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
                    placeholder="e.g. Kalaw"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Gender
                  </label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as AnimalGender)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Species *
                  </label>
                  <input
                    type="text"
                    required
                    value={formSpecies}
                    onChange={(e) => setFormSpecies(e.target.value)}
                    placeholder="e.g. Rufous Hornbill"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Species Type
                  </label>
                  <input
                    type="text"
                    value={formSpeciesType}
                    onChange={(e) => setFormSpeciesType(e.target.value)}
                    placeholder="e.g. Avian · Bucerotidae"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Enclosure ID
                  </label>
                  <input
                    type="text"
                    value={formEnclosureId}
                    onChange={(e) => setFormEnclosureId(e.target.value)}
                    placeholder="Leave blank if unassigned"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as AnimalStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
