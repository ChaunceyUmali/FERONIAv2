import { useState, useEffect, useMemo } from 'react'
import {
  Users,
  UserPlus,
  Search,
  ChevronDown,
  X,
  Pencil,
  ShieldCheck,
  Stethoscope,
  Wrench,
  Mail,
  Phone,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  api,
  type UserRecord,
  type UserRole,
  type UserStatus,
} from '../../lib/api'
import { generateUserId } from '../../lib/idGenerator'

const STAFF_ROLES: Array<'Keeper' | 'Veterinarian'> = [
  'Keeper',
  'Veterinarian',
]

const USER_STATUSES: UserStatus[] = ['Active', 'Inactive', 'Suspended']

const statusStyles: Record<UserStatus, { badge: string; dot: string }> = {
  Active: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    dot: 'bg-emerald-600',
  },
  Inactive: {
    badge: 'bg-stone-100 text-stone-700 border-stone-200/80',
    dot: 'bg-stone-500',
  },
  Suspended: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200/60',
    dot: 'bg-rose-600',
  },
}

const roleStyles: Record<UserRole, { badge: string; icon: typeof Wrench }> = {
  Keeper: {
    badge: 'bg-teal-50 text-teal-800 border-teal-200/60',
    icon: Wrench,
  },
  Veterinarian: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200/60',
    icon: Stethoscope,
  },
  Admin: {
    badge: 'bg-stone-100 text-stone-800 border-stone-200/80',
    icon: ShieldCheck,
  },
}

export default function UserManagement() {
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null)

  // Form state
  const [formUserId, setFormUserId] = useState('')
  const [idManuallyEdited, setIdManuallyEdited] = useState(false)
  const [formFirstName, setFormFirstName] = useState('')
  const [formLastName, setFormLastName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formRole, setFormRole] = useState<UserRole>('Keeper')
  const [formContactNumber, setFormContactNumber] = useState('')
  const [formStatus, setFormStatus] = useState<UserStatus>('Active')
  const [regeneratePassword, setRegeneratePassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Credential / email dispatch banner after creating or resetting temp password
  const [credentialNotice, setCredentialNotice] = useState<{
    name: string
    email: string
    userId: string
    temporaryPassword: string
    emailSent: boolean
    emailNote?: string
  } | null>(null)
  const [copiedPassword, setCopiedPassword] = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getUsers()
      setUsers(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load user accounts from database.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // Auto-generate role-based User ID on creation
  useEffect(() => {
    if (editingUser || idManuallyEdited) return
    setFormUserId(generateUserId(formRole, users))
  }, [formRole, users, editingUser, idManuallyEdited])

  // KPI metrics
  const totalUsers = users.length
  const keepersCount = users.filter((u) => u.role === 'Keeper').length
  const vetsCount = users.filter((u) => u.role === 'Veterinarian').length
  const activeCount = users.filter((u) => u.status === 'Active').length

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const q = searchQuery.trim().toLowerCase()
      if (q) {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase()
        const matches =
          user.user_id.toLowerCase().includes(q) ||
          fullName.includes(q) ||
          user.email.toLowerCase().includes(q) ||
          (user.contact_number && user.contact_number.toLowerCase().includes(q))
        if (!matches) return false
      }

      if (roleFilter !== 'All' && user.role !== roleFilter) return false
      if (statusFilter !== 'All' && user.status !== statusFilter) return false

      return true
    })
  }, [users, searchQuery, roleFilter, statusFilter])

  const hasActiveFilters =
    searchQuery !== '' || roleFilter !== 'All' || statusFilter !== 'All'

  const resetFilters = () => {
    setSearchQuery('')
    setRoleFilter('All')
    setStatusFilter('All')
  }

  const resetForm = () => {
    setEditingUser(null)
    setIdManuallyEdited(false)
    setFormRole('Keeper')
    setFormUserId(generateUserId('Keeper', users))
    setFormFirstName('')
    setFormLastName('')
    setFormEmail('')
    setFormContactNumber('')
    setFormStatus('Active')
    setRegeneratePassword(false)
    setSubmitError(null)
  }

  const openAddModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (user: UserRecord) => {
    setEditingUser(user)
    setIdManuallyEdited(true)
    setFormUserId(user.user_id)
    setFormFirstName(user.first_name)
    setFormLastName(user.last_name)
    setFormEmail(user.email)
    setFormRole(user.role)
    setFormContactNumber(user.contact_number || '')
    setFormStatus(user.status || 'Active')
    setRegeneratePassword(false)
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !formUserId.trim() ||
      !formFirstName.trim() ||
      !formLastName.trim() ||
      !formEmail.trim()
    ) {
      setSubmitError('User ID, First Name, Last Name, and Email are required.')
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      if (editingUser) {
        const res = await api.updateUser(editingUser.user_id, {
          first_name: formFirstName.trim(),
          last_name: formLastName.trim(),
          email: formEmail.trim().toLowerCase(),
          role: formRole,
          contact_number: formContactNumber.trim(),
          status: formStatus,
          regenerate_temp_password: regeneratePassword,
        })

        setUsers((prev) =>
          prev.map((u) => (u.user_id === res.user.user_id ? res.user : u)),
        )

        if (res.temporaryPassword) {
          setCredentialNotice({
            name: `${res.user.first_name} ${res.user.last_name}`,
            email: res.user.email,
            userId: res.user.user_id,
            temporaryPassword: res.temporaryPassword,
            emailSent: Boolean(res.emailSent),
            emailNote: res.emailNote,
          })
          setCopiedPassword(false)
        }
      } else {
        const res = await api.createUser({
          user_id: formUserId.trim().toUpperCase(),
          first_name: formFirstName.trim(),
          last_name: formLastName.trim(),
          email: formEmail.trim().toLowerCase(),
          role: formRole,
          contact_number: formContactNumber.trim(),
        })

        setUsers((prev) => [res.user, ...prev])
        setCredentialNotice({
          name: `${res.user.first_name} ${res.user.last_name}`,
          email: res.user.email,
          userId: res.user.user_id,
          temporaryPassword: res.temporaryPassword,
          emailSent: res.emailSent,
          emailNote: res.emailNote,
        })
        setCopiedPassword(false)
      }

      resetForm()
      setIsModalOpen(false)
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save user account.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const copyTempPassword = async () => {
    if (!credentialNotice) return
    try {
      await navigator.clipboard.writeText(credentialNotice.temporaryPassword)
      setCopiedPassword(true)
      setTimeout(() => setCopiedPassword(false), 2000)
    } catch {}
  }

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            User Management
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Create and manage Keeper and Veterinarian accounts with temporary onboarding credentials.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            title="Refresh from database"
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Account</span>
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
            onClick={fetchUsers}
            className="px-3 py-1 rounded-lg bg-amber-900/10 hover:bg-amber-900/20 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Temporary Password & Email Dispatch Banner */}
      {credentialNotice && (
        <div className="mb-6 p-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-green-950 text-emerald-300 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900">
                Credentials generated for {credentialNotice.name} ({credentialNotice.userId})
              </p>
              <p className="text-xs text-stone-600 mt-0.5">
                {credentialNotice.emailSent
                  ? `Temporary password emailed to ${credentialNotice.email}.`
                  : credentialNotice.emailNote ||
                    `Recorded email: ${credentialNotice.email}.`}
              </p>
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-emerald-200">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">
                  Temp Password:
                </span>
                <code className="font-mono text-sm font-bold text-green-950">
                  {credentialNotice.temporaryPassword}
                </code>
                <button
                  type="button"
                  onClick={copyTempPassword}
                  className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                >
                  {copiedPassword ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCredentialNotice(null)}
            className="self-start sm:self-center p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-white/60"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="User metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Accounts
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {totalUsers}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Registered staff accounts</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Keepers
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {keepersCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Daily care & habitat ops</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Veterinarians
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
            {vetsCount}
          </span>
          <p className="text-xs text-stone-500 mt-1.5">Clinical & health status</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Active Users
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              {activeCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
              {totalUsers > 0 ? Math.round((activeCount / totalUsers) * 100) : 0}%
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Authorized to sign in</p>
        </div>
      </section>

      {/* Users Table */}
      <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by User ID, name, email, or contact..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-700 hover:border-stone-300 focus:outline-none focus:border-green-900 cursor-pointer"
              >
                <option value="All">Role: All</option>
                <option value="Keeper">Keeper</option>
                <option value="Veterinarian">Veterinarian</option>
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
                {USER_STATUSES.map((st) => (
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
                <th className="py-3.5 px-6">User</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Password State</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-stone-400" />
                    Loading user accounts from Supabase...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                    No user accounts found. Click "Create Account" to add a Keeper or Veterinarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const statusStyle =
                    statusStyles[user.status] || statusStyles.Active
                  const roleConfig = roleStyles[user.role] || roleStyles.Keeper
                  const RoleIcon = roleConfig.icon
                  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase()

                  return (
                    <tr key={user.user_id} className="hover:bg-stone-50/70 transition-colors">
                      {/* Avatar, Full Name, User ID */}
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center font-sora font-bold text-xs text-green-950 shrink-0">
                            {initials || 'U'}
                          </div>
                          <div>
                            <span className="font-semibold text-stone-900 block">
                              {user.first_name} {user.last_name}
                            </span>
                            <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                              {user.user_id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${roleConfig.badge}`}
                        >
                          <RoleIcon className="w-3.5 h-3.5" />
                          {user.role}
                        </span>
                      </td>

                      {/* Email & Contact Number */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5 text-xs">
                          <span className="flex items-center gap-1.5 text-stone-800 font-medium">
                            <Mail className="w-3.5 h-3.5 text-stone-400" />
                            {user.email}
                          </span>
                          <span className="flex items-center gap-1.5 text-stone-500 tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-stone-400" />
                            {user.contact_number || '—'}
                          </span>
                        </div>
                      </td>

                      {/* Password State */}
                      <td className="py-3.5 px-4">
                        {user.must_change_password ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md">
                            Temp password pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 bg-stone-100 px-2.5 py-0.5 rounded-md">
                            Password updated
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusStyle.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {user.status}
                        </span>
                      </td>

                      {/* Edit */}
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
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
            Showing {filteredUsers.length} account{filteredUsers.length === 1 ? '' : 's'}
          </span>
          <span>Connected to Supabase</span>
        </div>
      </section>

      {/* Add / Edit User Modal */}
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
                  {editingUser ? 'Modify User Record' : 'Create Staff Account'}
                </h2>
                <p className="text-xs text-stone-500">
                  {editingUser
                    ? `Updating account details for ${editingUser.first_name} ${editingUser.last_name} (${editingUser.user_id}).`
                    : 'A changeable temporary password will be generated and sent to the recorded email.'}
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

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                  {submitError}
                </div>
              )}

              {/* Role & User ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Role *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {STAFF_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                    {editingUser?.role === 'Admin' && (
                      <option value="Admin">Admin</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    User ID *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    value={formUserId}
                    onChange={(e) => {
                      setIdManuallyEdited(true)
                      setFormUserId(e.target.value.toUpperCase())
                    }}
                    placeholder="e.g. KPR-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 font-mono text-sm font-semibold text-stone-900 focus:bg-white focus:outline-none focus:border-green-900 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* First Name & Last Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formFirstName}
                    onChange={(e) => setFormFirstName(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formLastName}
                    onChange={(e) => setFormLastName(e.target.value)}
                    placeholder="e.g. Vance"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Email & Contact Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="staff@feronia.org"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Contact Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formContactNumber}
                    onChange={(e) => setFormContactNumber(e.target.value)}
                    placeholder="e.g. +63 917 555 0123"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              {/* Status & Temporary Password Behavior */}
              {editingUser ? (
                <div className="space-y-4 pt-1">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                      Account Status
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as UserStatus)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                    >
                      {USER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer hover:bg-stone-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={regeneratePassword}
                      onChange={(e) => setRegeneratePassword(e.target.checked)}
                      className="mt-0.5 rounded border-stone-300 text-green-950 focus:ring-green-900"
                    />
                    <div>
                      <span className="text-xs font-semibold text-stone-800 block">
                        Generate & send new temporary password
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Replaces the current password and emails a fresh changeable temporary password to {formEmail || 'the user'}.
                      </span>
                    </div>
                  </label>
                </div>
              ) : (
                <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-700">
                      Default Account Status
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      Active
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-[11px] text-stone-500">
                    <KeyRound className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                    <span>
                      A changeable temporary password will be automatically generated and emailed to the recorded address upon creation.
                    </span>
                  </div>
                </div>
              )}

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
                      : editingUser
                        ? 'Save Changes'
                        : 'Create Account'}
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
