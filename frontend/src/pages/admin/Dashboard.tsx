import { useState } from 'react'
import {
  PawPrint,
  Trees,
  Package,
  Dna,
  Plus,
  Search,
  Check,
  AlertTriangle,
  ArrowUpRight,
  Clock,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'

interface CareTask {
  id: string
  task: string
  enclosure: string
  assignee: string
  due: string
  priority: 'High' | 'Normal'
  completed: boolean
}

const initialTasks: CareTask[] = [
  {
    id: 'TSK-104',
    task: 'Morning diet & hydration check',
    enclosure: 'ENC-02 · Aviary North',
    assignee: 'M. Santos',
    due: '08:30 AM',
    priority: 'High',
    completed: true,
  },
  {
    id: 'TSK-105',
    task: 'UVB lamp & humidity calibration',
    enclosure: 'ENC-07 · Reptile Terrarium',
    assignee: 'R. Alvarez',
    due: '10:00 AM',
    priority: 'High',
    completed: false,
  },
  {
    id: 'TSK-106',
    task: 'Post-quarantine weight log',
    enclosure: 'ENC-11 · Quarantine Bay B',
    assignee: 'Dr. E. Vance',
    due: '01:30 PM',
    priority: 'Normal',
    completed: false,
  },
  {
    id: 'TSK-107',
    task: 'Substrate sanitization & enrichment swap',
    enclosure: 'ENC-04 · Primate Habitat',
    assignee: 'J. Reyes',
    due: '03:00 PM',
    priority: 'Normal',
    completed: false,
  },
]

const enclosures = [
  { code: 'ENC-01', name: 'Savanna Reserve', species: '3 species · 18 animals', climate: '26°C · 45% RH', status: 'Optimal' },
  { code: 'ENC-02', name: 'Aviary North', species: '5 species · 42 animals', climate: '24°C · 60% RH', status: 'Optimal' },
  { code: 'ENC-07', name: 'Reptile Terrarium', species: '4 species · 16 animals', climate: '31°C · 72% RH', status: 'Attention' },
  { code: 'ENC-11', name: 'Quarantine Bay B', species: '1 species · 2 animals', climate: '23°C · 50% RH', status: 'Monitored' },
]

const inventoryAlerts = [
  { name: 'Avian Fortified Pellets', remaining: '14 kg', percent: 18, threshold: '50 kg' },
  { name: 'Electrolyte Solution (Vet)', remaining: '6 bottles', percent: 24, threshold: '25 bottles' },
  { name: 'Calcium + D3 Supplement', remaining: '3 tubs', percent: 30, threshold: '10 tubs' },
]

const recentEvents = [
  { time: '42m ago', title: 'Vaccination logged for #ANM-089 (Philippine Eagle)', category: 'Veterinary' },
  { time: '2h ago', title: 'Clutch inspection scheduled for Breeding Pair BP-04', category: 'Breeding' },
  { time: '4h ago', title: 'Restock request approved for Fresh Leafy Greens (80 kg)', category: 'Inventory' },
]

export default function Dashboard() {
  const [tasks, setTasks] = useState<CareTask[]>(initialTasks)
  const [searchQuery, setSearchQuery] = useState('')

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    )
  }

  const filteredTasks = tasks.filter(
    (t) =>
      t.task.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.enclosure.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignee.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const completedCount = tasks.filter((t) => t.completed).length

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Dashboard
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Daily overview of animal census, enclosure conditions, and facility operations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="pl-9 pr-3.5 py-2 w-52 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Record</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Key metrics">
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
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">148</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              +4 this month
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Across 12 active species</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Enclosures
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Trees className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              24<span className="text-lg font-semibold text-stone-400">/26</span>
            </span>
            <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums">
              92% occupied
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">1 habitat flagged for maintenance</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Low Stock Items
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">5</span>
            <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
              Needs restock
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">2 feeds · 3 veterinary supplies</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Breeding Pairs
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Dna className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">9</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              3 due soon
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">2 active incubation clutches</p>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 columns */}
        <div className="xl:col-span-8 space-y-6">
          {/* Daily Care Tasks */}
          <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Daily Operations Schedule
                </h2>
                <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                  {completedCount} of {tasks.length} routine tasks completed today
                </p>
              </div>
              <span className="text-xs font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-lg">
                Today
              </span>
            </div>

            <div className="divide-y divide-stone-100">
              {filteredTasks.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-stone-400">
                  No matching tasks found.
                </div>
              ) : (
                filteredTasks.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTask(item.id)}
                        aria-label={`Mark ${item.task} as ${item.completed ? 'incomplete' : 'complete'}`}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          item.completed
                            ? 'bg-green-950 border-green-950 text-white'
                            : 'border-stone-300 bg-white hover:border-green-900'
                        }`}
                      >
                        {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            item.completed ? 'line-through text-stone-400' : 'text-stone-900'
                          }`}
                        >
                          {item.task}
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5 truncate">
                          {item.enclosure} · Assigned to {item.assignee}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {item.priority === 'High' && !item.completed && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
                          Priority
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-stone-500 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-stone-400" />
                        {item.due}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Enclosure Status Table */}
          <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Enclosure Monitoring
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Live habitat environmental readings and census counts
                </p>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-xs font-semibold text-green-900 hover:text-green-700 transition-colors"
              >
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] font-semibold uppercase tracking-wider text-stone-400 bg-stone-50/50">
                    <th className="py-3 px-6">Habitat</th>
                    <th className="py-3 px-4">Census</th>
                    <th className="py-3 px-4">Climate</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {enclosures.map((enc) => (
                    <tr key={enc.code} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <span className="font-semibold text-stone-900 block">{enc.name}</span>
                        <span className="text-xs text-stone-400 font-mono">{enc.code}</span>
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">{enc.species}</td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">{enc.climate}</td>
                      <td className="py-3.5 px-6 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            enc.status === 'Optimal'
                              ? 'bg-emerald-50 text-emerald-800'
                              : enc.status === 'Attention'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              enc.status === 'Optimal'
                                ? 'bg-emerald-600'
                                : enc.status === 'Attention'
                                  ? 'bg-amber-600'
                                  : 'bg-stone-500'
                            }`}
                          />
                          {enc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right 4 columns */}
        <div className="xl:col-span-4 space-y-6">
          {/* Inventory Watchlist */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Inventory Watchlist
                </h2>
              </div>
              <span className="text-xs font-medium text-stone-400">Below 35%</span>
            </div>

            <div className="space-y-4">
              {inventoryAlerts.map((item) => (
                <div key={item.name}>
                  <div className="flex items-baseline justify-between text-sm mb-1.5">
                    <span className="font-medium text-stone-800">{item.name}</span>
                    <span className="text-xs font-semibold text-stone-600 tabular-nums">
                      {item.remaining}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1 tabular-nums">
                    Reorder threshold: {item.threshold}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Activity Feed */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-6">
            <h2 className="font-sora text-base font-bold text-stone-900 mb-4">
              Recent Activity
            </h2>
            <div className="space-y-4">
              {recentEvents.map((ev, index) => (
                <div key={index} className="flex gap-3">
                  <div className="mt-1.5 w-2 h-2 rounded-full bg-green-900 shrink-0" />
                  <div>
                    <p className="text-sm text-stone-800 leading-snug">{ev.title}</p>
                    <p className="text-xs text-stone-400 mt-1">
                      {ev.category} · {ev.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  )
}
