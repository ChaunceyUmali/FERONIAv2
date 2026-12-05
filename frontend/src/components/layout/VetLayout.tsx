import { type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutGrid,
  PawPrint,
  CalendarCheck2,
  Pill,
  FolderOpen,
  Home,
  Search,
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
 * Five navigation items matching the Veterinarian Portal sidebar:
 * 1. Dashboard, 2. Animals, 3. Clinical Tasks, 4. Treatments, 5. Medical Records
 * Existing routes are preserved without modification.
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
    label: 'Clinical Tasks',
    mobileLabel: 'Tasks',
    to: '/vet/follow-ups',
    icon: <CalendarCheck2 className="w-[18px] h-[18px]" />,
    mobileIcon: <CalendarCheck2 className="w-5 h-5" />,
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

function SidebarNatureSilhouette() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden mt-auto pt-4"
    >
      <svg
        viewBox="0 0 240 150"
        className="w-full h-36 block"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="sidebarHillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A7D7B8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6BB184" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="sidebarHillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4B9668" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#1D6B3B" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Distant rolling hill & faint foliage */}
        <path
          d="M0 150 L0 102 Q58 84 124 98 Q182 110 240 86 L240 150 Z"
          fill="url(#sidebarHillBack)"
        />

        {/* Tree on the left */}
        <g fill="#5FA87A" fillOpacity="0.55">
          <rect x="44" y="64" width="6" height="44" rx="2" />
          <path d="M47 78 L33 65 L36 62 L47 73 Z" />
          <path d="M47 72 L60 58 L63 61 L47 77 Z" />
          <circle cx="47" cy="46" r="21" />
          <circle cx="31" cy="54" r="14" />
          <circle cx="63" cy="53" r="15" />
          <circle cx="46" cy="33" r="14" />
        </g>

        {/* Small birds */}
        <g stroke="#4A8E64" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M98 38 Q103 33 108 38 Q113 33 118 38" />
          <path d="M126 52 Q130 48 134 52 Q138 48 142 52" />
          <path d="M148 42 Q151 39 154 42 Q157 39 160 42" />
        </g>

        {/*Foreground grass hill */}
        <path
          d="M0 150 L0 116 Q72 98 144 114 Q198 124 240 108 L240 150 Z"
          fill="url(#sidebarHillFront)"
        />

        {/* Deer silhouette */}
        <g transform="translate(88, 61)" fill="#3F8559" fillOpacity="0.88">
          <path d="M22 48 L24 30 C24 25 29 22 36 22 C43 22 48 18 50 11 L52 6 L47 1 M52 6 L57 0 M50 11 C53 12 56 12 57 15 C57 17 53 18 50 19 L47 29 L50 48 L46 48 L43 32 L32 32 L29 48 L25 48 L28 33 L25 48 Z" />
          {/* Antler branches */}
          <path d="M51 3 L45 -2 M52 5 L56 1" stroke="#3F8559" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Small fawn silhouette */}
        <g transform="translate(152, 91)" fill="#4D9468" fillOpacity="0.82">
          <path d="M6 21 L7 13 C7 10 10 9 14 9 C17 9 19 7 20 3 L23 2 L24 4 L21 6 L20 12 L22 21 L20 21 L18 14 L12 14 L10 21 L8 21 L9 14 Z" />
        </g>
      </svg>
    </div>
  )
}

interface VetLayoutProps {
  children: ReactNode
  onSelectAnimal?: (animalId: string) => void
  onSearchClick?: () => void
  searchActive?: boolean
}

export default function VetLayout({
  children,
  onSelectAnimal,
  onSearchClick,
  searchActive = false,
}: VetLayoutProps) {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-stone-900 flex overflow-x-hidden">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 sticky top-0 h-screen bg-white border-r border-stone-200/70">
        {/* Brand header */}
        <div className="px-5 pt-6 pb-5">
          <Link to="/vet/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#116B34] flex items-center justify-center shrink-0 shadow-xs">
              <span className="font-sora text-white font-bold text-lg tracking-tight">F</span>
            </div>
            <div className="leading-tight">
              <span className="font-sora text-[17px] font-extrabold tracking-tight text-stone-900 block">
                FERONIA
              </span>
              <span className="text-xs font-medium text-stone-500 block mt-0.5">
                Veterinary Portal
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation links (5 items) */}
        <nav
          className="flex-1 px-3.5 py-2 space-y-1.5 overflow-y-auto"
          aria-label="Veterinarian navigation"
        >
          {vetNavItems.map(({ label, to, icon }) => {
            const isActive =
              pathname === to ||
              (to === '/vet/dashboard' && pathname === '/vet') ||
              (to === '/vet/records' && pathname.startsWith('/vet/medical-records')) ||
              (to !== '/vet/dashboard' && pathname.startsWith(to))

            return (
              <Link
                key={to}
                to={to}
                className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#116B34] text-white font-semibold shadow-xs'
                    : 'text-stone-700 hover:bg-emerald-50/60 hover:text-[#116B34]'
                }`}
              >
                <span
                  className={`transition-colors shrink-0 ${
                    isActive ? 'text-white' : 'text-stone-600 group-hover:text-[#116B34]'
                  }`}
                >
                  {icon}
                </span>
                <span className="truncate">{label}</span>
              </Link>
            )
          })}
        </nav>

        <SidebarNatureSilhouette />
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden h-14 px-3.5 bg-white border-b border-stone-200/80 flex items-center justify-between sticky top-0 z-30">
          <Link to="/vet/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#116B34] flex items-center justify-center shrink-0">
              <span className="font-sora text-white font-bold text-sm tracking-tight">F</span>
            </div>
            <div className="leading-tight min-w-0">
              <span className="font-sora font-extrabold text-sm text-stone-900 tracking-tight block">
                FERONIA
              </span>
              <span className="text-[11px] font-medium text-stone-500 block truncate">
                Veterinary Portal
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSearchClick && (
              <button
                type="button"
                onClick={onSearchClick}
                aria-label="Toggle animal search"
                aria-expanded={searchActive}
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-2xs ${
                  searchActive
                    ? 'bg-[#EFF7F0] border-emerald-300 text-[#116B34]'
                    : 'bg-white border-stone-200/90 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Search className="w-[17px] h-[17px]" />
              </button>
            )}
            <VetHeaderActions
              compact
              onSelectAnimal={(id) => {
                if (onSelectAnimal) onSelectAnimal(id)
              }}
            />
          </div>
        </header>

        <main className="flex-1 px-3.5 pt-4 pb-24 sm:p-6 lg:px-8 lg:py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (5 navigation items) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200/90 px-1.5 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 gap-0.5 py-1">
            {vetNavItems.map(({ mobileLabel, to, mobileIcon }) => {
              const isActive =
                pathname === to ||
                (to === '/vet/dashboard' && pathname === '/vet') ||
                (to === '/vet/records' && pathname.startsWith('/vet/medical-records')) ||
                (to !== '/vet/dashboard' && pathname.startsWith(to))

              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl gap-0.5 text-[11px] transition-colors min-h-[52px] ${
                    isActive
                      ? 'bg-[#EFF7F0] text-[#116B34] font-semibold'
                      : 'text-stone-500 hover:text-stone-800 font-medium'
                  }`}
                >
                  <span
                    className={`transition-colors ${
                      isActive ? 'text-[#116B34]' : 'text-stone-400'
                    }`}
                  >
                    {mobileIcon}
                  </span>
                  <span className="truncate max-w-full leading-tight">{mobileLabel}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
