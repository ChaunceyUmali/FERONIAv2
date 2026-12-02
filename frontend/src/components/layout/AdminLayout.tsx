import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  PawPrint,
  Trees,
  Package,
  Dna,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  ClipboardCheck,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: ReactNode
}

const adminNavItems: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
  { label: 'Animals', to: '/admin/animals', icon: <PawPrint className="w-[18px] h-[18px]" /> },
  { label: 'Approval Request', to: '/admin/approval-requests', icon: <ClipboardCheck className="w-[18px] h-[18px]" /> },
  { label: 'Enclosure', to: '/admin/enclosure', icon: <Trees className="w-[18px] h-[18px]" /> },
  { label: 'Inventory', to: '/admin/inventory', icon: <Package className="w-[18px] h-[18px]" /> },
  { label: 'Breeding', to: '/admin/breeding', icon: <Dna className="w-[18px] h-[18px]" /> },
  { label: 'User Management', to: '/admin/users', icon: <Users className="w-[18px] h-[18px]" /> },
  { label: 'Reports', to: '/admin/reports', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
]

interface AdminLayoutProps {
  children: ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-stone-200/80">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-stone-100">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-green-950 flex items-center justify-center">
            <span className="font-sora text-white font-bold text-sm tracking-tight">F</span>
          </div>
          <div className="leading-none">
            <span className="font-sora text-base font-extrabold tracking-tight text-stone-900 block">
              FERONIA
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-stone-400">
              Admin Console
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Admin navigation">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          Operations
        </p>
        {adminNavItems.map(({ label, to, icon }) => {
          const isActive = pathname === to || (to === '/admin/dashboard' && pathname === '/admin')
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${isActive
                ? 'bg-green-950 text-white shadow-xs'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
            >
              <span
                className={`transition-colors ${isActive ? 'text-emerald-300' : 'text-stone-400 group-hover:text-stone-700'
                  }`}
              >
                {icon}
              </span>
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Bottom user & logout */}
      <div className="p-3 border-t border-stone-100 space-y-1">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-green-950 font-semibold text-xs flex items-center justify-center shrink-0">
            FA
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-stone-900 truncate">Facility Admin</p>
            <p className="text-xs text-stone-400 truncate">admin@feronia.org</p>
          </div>
        </div>
        <Link
          to="/login"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition-colors"
        >
          <LogOut className="w-[17px] h-[17px] text-stone-400" />
          <span>Sign Out</span>
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-stone-900 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-950/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="lg:hidden h-14 px-4 bg-white border-b border-stone-200/80 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-2 rounded-lg text-stone-600 hover:bg-stone-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-sora font-extrabold text-stone-900 tracking-tight">FERONIA</span>
          </div>
          <span className="text-xs font-medium text-stone-500">Admin</span>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
