import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  LogOut,
  QrCode,
  Settings,
  User,
  UserCircle2,
  X,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'
import { useVetData } from '../../context/VetDataContext'

interface VetHeaderActionsProps {
  onSelectAnimal: (animalId: string) => void
  compact?: boolean
}

export function VetHeaderActions({
  onSelectAnimal,
  compact = false,
}: VetHeaderActionsProps) {
  const {
    data,
    pendingObservations,
    todaysFollowUps,
    summaryCounts,
    markObservationReviewed,
  } = useVetData()

  const [qrOpen, setQrOpen] = useState(false)
  const [qrInput, setQrInput] = useState('')
  const [qrError, setQrError] = useState<string | null>(null)

  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileModal, setProfileModal] = useState<'profile' | 'settings' | null>(null)

  const [autoOpenDrawerOnScan, setAutoOpenDrawerOnScan] = useState(true)

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const alertCount = summaryCounts.newObservationsCount + summaryCounts.followUpsDueToday
  const vetName = data?.currentVet.name ?? 'Dr. Sarah Reyes'
  const vetEmail = data?.currentVet.email ?? 'vet@feronia.org'
  const vetLicense = data?.currentVet.licenseNo ?? 'PRC-VET-019482'

  const handleQrLookup = (rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase()
    if (!normalized || !data) {
      setQrError('Enter or select an Animal ID QR code (e.g. ANM-108).')
      return
    }
    const found = data.animals.find((a) => a.id.toUpperCase() === normalized)
    if (!found) {
      setQrError(`No animal found with QR / ID "${normalized}".`)
      return
    }
    setQrError(null)
    setQrOpen(false)
    setQrInput('')
    if (autoOpenDrawerOnScan) {
      onSelectAnimal(found.id)
    }
  }

  return (
    <div ref={containerRef} className="flex items-center gap-1.5 sm:gap-2 relative">
      {/* QR Scanner Button */}
      <button
        type="button"
        onClick={() => {
          setQrOpen(true)
          setNotifOpen(false)
          setProfileOpen(false)
          setQrError(null)
        }}
        aria-label="Open QR Scanner"
        title="QR Scanner"
        className={`${
          compact ? 'w-9 h-9' : 'w-10 h-10'
        } rounded-full bg-white border border-stone-200/90 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200 flex items-center justify-center transition-colors shadow-2xs`}
      >
        <QrCode className="w-[18px] h-[18px]" />
      </button>

      {/* Notifications Button + Popover */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setNotifOpen((prev) => !prev)
            setProfileOpen(false)
          }}
          aria-label="Notifications"
          title="Notifications"
          className={`${
            compact ? 'w-9 h-9' : 'w-10 h-10'
          } relative rounded-full bg-white border border-stone-200/90 text-stone-700 hover:bg-stone-50 flex items-center justify-center transition-colors shadow-2xs`}
        >
          <Bell className="w-[18px] h-[18px]" />
          {alertCount > 0 && (
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-stone-200 shadow-xl p-4 z-50">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-sora text-sm font-bold text-stone-900">Notifications</p>
                <p className="text-[11px] text-stone-500">
                  Keeper observations &amp; today&apos;s follow-ups
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {pendingObservations.slice(0, 3).map(({ observation, animal }) => (
                <button
                  key={observation.id}
                  type="button"
                  onClick={() => {
                    markObservationReviewed(observation.id)
                    setNotifOpen(false)
                    onSelectAnimal(animal.id)
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-stone-50 hover:bg-emerald-50/60 border border-stone-200/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-900">
                      {animal.id} {animal.name}
                    </span>
                    {observation.isNew && (
                      <span className="text-[10px] font-semibold bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded-full">
                        New Report
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5">
                    {observation.concern}
                  </p>
                </button>
              ))}

              {todaysFollowUps.slice(0, 2).map(({ followUp, animal }) => (
                <Link
                  key={followUp.id}
                  to="/vet/follow-ups"
                  onClick={() => setNotifOpen(false)}
                  className="block p-2.5 rounded-xl bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-900">
                      Follow-up · {animal.id} {animal.name}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {followUp.dueTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5">
                    {followUp.reason}
                  </p>
                </Link>
              ))}

              {pendingObservations.length === 0 && todaysFollowUps.length === 0 && (
                <p className="text-xs text-stone-500 py-4 text-center">
                  All caught up — no pending alerts.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Profile Icon + Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setProfileOpen((prev) => !prev)
            setNotifOpen(false)
          }}
          aria-label="Veterinarian profile menu"
          aria-expanded={profileOpen}
          className={`${
            compact ? 'w-9 h-9' : 'w-10 h-10'
          } rounded-full bg-white border border-stone-200/90 text-stone-700 hover:bg-stone-50 flex items-center justify-center transition-colors shadow-2xs`}
        >
          <UserCircle2 className="w-5 h-5" />
        </button>

        {profileOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-stone-200 shadow-xl py-2 z-50"
          >
            <div className="px-4 py-2.5 border-b border-stone-100">
              <p className="text-sm font-bold text-stone-900 truncate">{vetName}</p>
              <p className="text-xs text-stone-500 truncate">{vetEmail}</p>
            </div>

            <div className="py-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  setProfileModal('profile')
                }}
                className="w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
              >
                <User className="w-4 h-4 text-stone-400" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  setProfileModal('settings')
                }}
                className="w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
              >
                <Settings className="w-4 h-4 text-stone-400" />
                <span>Settings</span>
              </button>
            </div>

            <div className="pt-1 border-t border-stone-100">
              <Link
                to="/login"
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                className="w-full px-4 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50/70 flex items-center gap-2.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setQrOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-sora text-base font-bold text-stone-900">
                    Enclosure / Animal QR Scanner
                  </h2>
                  <p className="text-xs text-stone-500">
                    Scan or enter an Animal ID tag to open its clinical record.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
                aria-label="Close QR scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleQrLookup(qrInput)
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Enter Animal ID (e.g. ANM-108)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-green-900 hover:bg-green-950 text-white text-sm font-semibold"
                >
                  Open
                </button>
              </form>

              {qrError && <p className="text-xs text-rose-600">{qrError}</p>}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                  Quick Tag Lookup
                </p>
                <div className="flex flex-wrap gap-2">
                  {(data?.animals ?? []).slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => handleQrLookup(a.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200/80 text-xs font-medium text-stone-700"
                    >
                      {a.id} · {a.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile / Settings Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setProfileModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="font-sora text-base font-bold text-stone-900">
                {profileModal === 'profile' ? 'Veterinarian Profile' : 'Portal Settings'}
              </h2>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileModal === 'profile' ? (
              <div className="p-5 space-y-3 text-sm">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                  <div className="w-11 h-11 rounded-full bg-green-900 text-white font-sora font-bold flex items-center justify-center">
                    {data?.currentVet.initials ?? 'SR'}
                  </div>
                  <div>
                    <p className="font-bold text-stone-900">{vetName}</p>
                    <p className="text-xs text-stone-600">{vetEmail}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                    <span className="text-stone-400 block">Role</span>
                    <span className="font-semibold text-stone-800 inline-flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Authorized Veterinarian
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                    <span className="text-stone-400 block">License No.</span>
                    <span className="font-mono font-semibold text-stone-800 mt-0.5 block">
                      {vetLicense}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-3 text-sm">
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-stone-900">
                      Auto-open clinical drawer on QR scan
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Opens the animal&apos;s clinical profile immediately after lookup.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoOpenDrawerOnScan}
                    onChange={(e) => setAutoOpenDrawerOnScan(e.target.checked)}
                    className="accent-green-900 w-4 h-4"
                  />
                </label>

                <div className="flex items-center gap-2 text-xs text-emerald-800 pt-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Preferences saved for this session.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
