import { type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutGrid,
  PawPrint,
  Calendar,
  Pill,
  FolderOpen,
  Home,
} from 'lucide-react'
import { VetHeaderActions } from '../vet/VetHeaderControls'

interface VetNavItem {
  label: string
  mobileLabel: string
  to: string
  icon: ReactNode
  mobileIcon: ReactNode
}

/**
 * Exactly FIVE navigation items as required:
 * 1. Dashboard, 2. Animals, 3. Follow-ups, 4. Treatments, 5. Medical Records
 */
const vetNavItems: VetNavItem[] = [
  {
    label: 'Dashboard',
    mobileLabel: 'Dashboard',
    to: '/vet/dashboard',
    icon: <LayoutGrid className="w-[18px] h-[18px]" />,
    mobileIcon: <Home className="w-5 h-5" />,
  },
  {
    label: 'Animals',
    mobileLabel: 'Animals',
    to: '/vet/animals',
    icon: <PawPrint className="w-[18px] h-[18px]" />,
    mobileIcon: <PawPrint className="w-5 h-5" />,
  },
  {
    label: 'Follow-ups',
    mobileLabel: 'Follow-ups',
    to: '/vet/follow-ups',
    icon: <Calendar className="w-[18px] h-[18px]" />,
    mobileIcon: <Calendar className="w-5 h-5" />,
  },
  {
    label: 'Treatments',
    mobileLabel: 'Treatments',
    to: '/vet/treatments',
    icon: <Pill className="w-[18px] h-[18px]" />,
    mobileIcon: <Pill className="w-5 h-5" />,
  },
  {
    label: 'Medical Records',
    mobileLabel: 'Records',
    to: '/vet/records',
    icon: <FolderOpen className="w-[18px] h-[18px]" />,
    mobileIcon: <FolderOpen className="w-5 h-5" />,
  },
]

function SidebarBotanicalSilhouette() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden px-0 pt-4 mt-auto"
    >
      <svg
        viewBox="0 0 240 120"
        className="w-full h-24 text-emerald-700/15"
        fill="currentColor"
      >
        <path d="M0 120 L0 95 Q55 78 115 92 Q175 104 240 82 L240 120 Z" />
        <path
          d="M0 120 L0 105 Q70 92 140 104 Q195 112 240 96 L240 120 Z"
          className="text-green-800/20"
          fill="currentColor"
        />
        <g transform="translate(110, 32)" className="text-green-900/20">
          <path d="M22 65 L24 40 C24 34 32 30 38 30 C45 30 52 26 55 18 L57 12 L52 6 M57 12 L63 5 M55 18 C58 19 62 19 63 22 C63 25 58 26 55 27 L52 38 L56 65 L52 65 L48 44 L36 44 L32 65 L28 65 L31 45 L26 65 Z" />
        </g>
      </svg>
    </div>
  )
}

interface VetLayoutProps {
  children: ReactNode
  onSelectAnimal?: (animalId: string) => void
}

export default function VetLayout({ children, onSelectAnimal }: VetLayoutProps) {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-stone-900 flex overflow-x-hidden">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 sticky top-0 h-screen bg-white border-r border-stone-200/80">
        {/* Brand header */}
        <div className="h-16 px-5 flex items-center border-b border-stone-100">
          <Link to="/vet/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-green-900 flex items-center justify-center shrink-0 shadow-2xs">
              <span className="font-sora text-white font-bold text-sm tracking-tight">F</span>
            </div>
            <div className="leading-none">
              <span className="font-sora text-base font-extrabold tracking-tight text-stone-900 block">
                FERONIA
              </span>
              <span className="text-[11px] font-medium text-stone-500 block mt-0.5">
                Veterinary Portal
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation links (5 items) */}
        <nav
          className="flex-1 px-3 py-5 space-y-1 overflow-y-auto"
          aria-label="Veterinarian navigation"
        >
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Operations
          </p>
          {vetNavItems.map(({ label, to, icon }) => {
            const isActive =
              pathname === to ||
              (to === '/vet/dashboard' && pathname === '/vet') ||
              (to !== '/vet/dashboard' && pathname.startsWith(to))

            return (
              <Link
                key={to}
                to={to}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-green-900 text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <span
                  className={`transition-colors ${
                    isActive ? 'text-emerald-200' : 'text-stone-400 group-hover:text-stone-700'
                  }`}
                >
                  {icon}
                </span>
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>

        <SidebarBotanicalSilhouette />
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar (matches mobile reference header: Logo + QR + Bell + Profile) */}
        <header className="lg:hidden h-14 px-4 bg-white border-b border-stone-200/80 flex items-center justify-between sticky top-0 z-30">
          <Link to="/vet/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-green-900 flex items-center justify-center shrink-0">
              <span className="font-sora text-white font-bold text-sm tracking-tight">F</span>
            </div>
            <div className="leading-tight min-w-0">
              <span className="font-sora font-extrabold text-sm text-stone-900 tracking-tight block">
                FERONIA
              </span>
              <span className="text-[11px] font-medium text-stone-500 block">
                Veterinary Portal
              </span>
            </div>
          </Link>

          <VetHeaderActions
            compact
            onSelectAnimal={(id) => {
              if (onSelectAnimal) onSelectAnimal(id)
            }}
          />
        </header>

        <main className="flex-1 px-4 pt-5 pb-24 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (Exact 5 navigation items) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200/90 px-1 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5">
            {vetNavItems.map(({ mobileLabel, to, mobileIcon }) => {
              const isActive =
                pathname === to ||
                (to === '/vet/dashboard' && pathname === '/vet') ||
                (to !== '/vet/dashboard' && pathname.startsWith(to))

              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex flex-col items-center justify-center py-2 px-1 gap-1 text-[11px] font-medium transition-colors min-h-[56px] ${
                    isActive
                      ? 'text-green-900 font-semibold'
                      : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <span
                    className={`px-3 py-0.5 rounded-full transition-colors ${
                      isActive ? 'bg-green-900 text-white' : 'text-stone-400'
                    }`}
                  >
                    {mobileIcon}
                  </span>
                  <span className="truncate max-w-full">{mobileLabel}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
