import { useState, useEffect, useMemo } from 'react'
import {
  Package,
  Archive,
  ArchiveRestore,
  Plus,
  Search,
  ChevronDown,
  X,
  Pencil,
  AlertTriangle,
  CheckCircle2,
  Layers,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  api,
  type InventoryRecord,
  type InventoryStatus,
} from '../../lib/api'
import { generateInventoryId } from '../../lib/idGenerator'

const INVENTORY_CATEGORIES = [
  'Feed & Nutrition',
  'Veterinary Medicine',
  'Supplements',
  'Habitat & Maintenance',
  'Cleaning & Sanitation',
  'Equipment',
]

const INVENTORY_UNITS = [
  'kg',
  'g',
  'L',
  'mL',
  'pcs',
  'bottles',
  'tubs',
  'packs',
  'boxes',
]

const INVENTORY_STATUSES: InventoryStatus[] = [
  'Available',
  'Low Stock',
  'Out of Stock',
  'Reserved',
]

const statusStyles: Record<InventoryStatus, { badge: string; dot: string }> = {
  Available: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  'Low Stock': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200/60',
    dot: 'bg-amber-600',
  },
  'Out of Stock': {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
  Reserved: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    dot: 'bg-sky-600',
  },
}

export default function Inventory() {
  const [items, setItems] = useState<InventoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryRecord | null>(null)

  // Add / Edit form state
  const [formId, setFormId] = useState('')
  const [idManuallyEdited, setIdManuallyEdited] = useState(false)
  const [formItemName, setFormItemName] = useState('')
  const [formCategory, setFormCategory] = useState(INVENTORY_CATEGORIES[0])
  const [formQuantity, setFormQuantity] = useState('0')
  const [formUnit, setFormUnit] = useState(INVENTORY_UNITS[0])
  const [formReorderLevel, setFormReorderLevel] = useState('10')
  const [formStatus, setFormStatus] = useState<InventoryStatus>('Available')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const fetchInventory = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getInventory()
      setItems(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load inventory records from database.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInventory()
  }, [])

  // Auto-generate Inventory ID when adding
  useEffect(() => {
    if (editingItem || idManuallyEdited) return
    setFormId(generateInventoryId(items))
  }, [items, editingItem, idManuallyEdited])

  const activeItems = useMemo(
    () => items.filter((item) => !item.archived),
    [items],
  )

  const archivedCount = useMemo(
    () => items.filter((item) => item.archived).length,
    [items],
  )

  // KPI metrics
  const totalItems = activeItems.length
  const availableCount = activeItems.filter((i) => i.status === 'Available').length
  const belowReorderCount = activeItems.filter(
    (i) => Number(i.quantity) <= Number(i.reorder_level),
  ).length
  const categoriesCount = new Set(activeItems.map((i) => i.category)).size

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (Boolean(item.archived) !== showArchived) return false

      const q = searchQuery.trim().toLowerCase()
      if (q) {
        const matches =
          item.id.toLowerCase().includes(q) ||
          item.item_name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.unit.toLowerCase().includes(q)
        if (!matches) return false
      }

      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false
      if (statusFilter !== 'All' && item.status !== statusFilter) return false

      return true
    })
  }, [items, showArchived, searchQuery, categoryFilter, statusFilter])

  const hasActiveFilters =
    searchQuery !== '' || categoryFilter !== 'All' || statusFilter !== 'All'

  const resetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('All')
    setStatusFilter('All')
  }

  const resetForm = () => {
    setEditingItem(null)
    setIdManuallyEdited(false)
    setFormId(generateInventoryId(items))
    setFormItemName('')
    setFormCategory(INVENTORY_CATEGORIES[0])
    setFormQuantity('0')
    setFormUnit(INVENTORY_UNITS[0])
    setFormReorderLevel('10')
    setFormStatus('Available')
    setSubmitError(null)
  }

  const openAddModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (item: InventoryRecord) => {
    setEditingItem(item)
    setIdManuallyEdited(true)
    setFormId(item.id)
    setFormItemName(item.item_name)
    setFormCategory(item.category)
    setFormQuantity(String(item.quantity))
    setFormUnit(item.unit)
    setFormReorderLevel(String(item.reorder_level))
    setFormStatus(item.status || 'Available')
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formId.trim() || !formItemName.trim() || !formCategory.trim()) {
      setSubmitError('Inventory ID, Item Name, and Category are required.')
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      const parsedQty = Math.max(0, Number(formQuantity) || 0)
      const parsedReorder = Math.max(0, Number(formReorderLevel) || 0)

      if (editingItem) {
        const updated = await api.updateInventoryItem(editingItem.id, {
          item_name: formItemName.trim(),
          category: formCategory,
          quantity: parsedQty,
          unit: formUnit,
          reorder_level: parsedReorder,
          status: formStatus,
        })
        setItems((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        )
      } else {
        const created = await api.createInventoryItem({
          id: formId.trim().toUpperCase(),
          item_name: formItemName.trim(),
          category: formCategory,
          quantity: parsedQty,
          unit: formUnit,
          reorder_level: parsedReorder,
          status: formStatus,
        })
        setItems((prev) => [created, ...prev])
        setShowArchived(false)
      }

      resetForm()
      setIsModalOpen(false)
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save inventory item.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const toggleArchive = async (item: InventoryRecord) => {
    try {
      const updated = await api.toggleInventoryArchive(item.id, !item.archived)
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update archive state.',
      )
    }
  }

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Inventory
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Track feeds, veterinary supplies, equipment stock levels, and reorder thresholds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchInventory}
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
            <span>{showArchived ? 'Active Items' : 'Archive'}</span>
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
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Items</span>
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
            onClick={fetchInventory}
            className="px-3 py-1 rounded-lg bg-amber-900/10 hover:bg-amber-900/20 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Inventory metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Items
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {totalItems}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Active inventory SKUs</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Available
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {availableCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
              {totalItems > 0 ? Math.round((availableCount / totalItems) * 100) : 0}%
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Ready for facility use</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Needs Reorder
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {belowReorderCount}
            </span>
            {belowReorderCount > 0 && (
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
                At or below limit
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Quantity ≤ reorder level</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Categories
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {categoriesCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Distinct supply groups</p>
        </div>
      </section>

      {/* Inventory Records Table */}
      <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Inventory ID, item name, or category..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer"
              >
                <option value="All">Category: All</option>
                {INVENTORY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer"
              >
                <option value="All">Status: All</option>
                {INVENTORY_STATUSES.map((st) => (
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

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-100 text-[11px] font-semibold uppercase tracking-wider text-stone-400 bg-stone-50/50">
                <th className="py-3.5 px-6">Inventory ID & Item</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Quantity & Unit</th>
                <th className="py-3.5 px-4">Reorder Level</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-stone-400" />
                    Loading inventory from Supabase...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    {showArchived
                      ? 'No archived inventory items match your filters.'
                      : 'No inventory items found. Click "Add Items" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const currentStatus: InventoryStatus =
                    item.status in statusStyles ? item.status : 'Available'
                  const style = statusStyles[currentStatus]
                  const isLow = Number(item.quantity) <= Number(item.reorder_level)

                  return (
                    <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                      {/* Inventory ID & Item Name */}
                      <td className="py-3.5 px-6">
                        <span className="font-semibold text-stone-900 block">
                          {item.item_name}
                        </span>
                        <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                          {item.id}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 text-stone-700 font-medium">
                        {item.category}
                      </td>

                      {/* Quantity & Unit */}
                      <td className="py-3.5 px-4 tabular-nums">
                        <span
                          className={`font-semibold ${
                            isLow ? 'text-amber-700' : 'text-stone-900'
                          }`}
                        >
                          {item.quantity}
                        </span>{' '}
                        <span className="text-xs text-stone-500">{item.unit}</span>
                      </td>

                      {/* Reorder Level */}
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">
                        {item.reorder_level}{' '}
                        <span className="text-xs text-stone-400">{item.unit}</span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                          {currentStatus}
                        </span>
                      </td>

                      {/* Edit & Archive / Restore */}
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleArchive(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                          >
                            {item.archived ? (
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

        <div className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between text-xs text-stone-500">
          <span className="tabular-nums">
            Showing {filteredItems.length} {showArchived ? 'archived' : 'active'} item
            {filteredItems.length === 1 ? '' : 's'}
          </span>
          <span>Connected to Supabase</span>
        </div>
      </section>

      {/* Add / Edit Inventory Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  {editingItem ? 'Edit Inventory Item' : 'Add Inventory Item'}
                </h2>
                <p className="text-xs text-stone-500">
                  {editingItem
                    ? `Updating details for ${editingItem.item_name} (${editingItem.id}).`
                    : 'Register a new supply item with stock quantity and reorder threshold.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                  {submitError}
                </div>
              )}

              {/* Inventory ID & Item Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Inventory ID *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingItem)}
                    value={formId}
                    onChange={(e) => {
                      setIdManuallyEdited(true)
                      setFormId(e.target.value.toUpperCase())
                    }}
                    placeholder="e.g. INV-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 font-mono text-sm font-semibold text-stone-900 focus:bg-white focus:outline-none focus:border-green-900 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formItemName}
                    onChange={(e) => setFormItemName(e.target.value)}
                    placeholder="e.g. Calcium + D3 Powder"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Category & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {INVENTORY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Status *
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as InventoryStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {INVENTORY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quantity, Unit, Reorder Level */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-green-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Unit *
                  </label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {INVENTORY_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Reorder Level *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={formReorderLevel}
                    onChange={(e) => setFormReorderLevel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
                      : editingItem
                        ? 'Update Item'
                        : 'Save Item'}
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
