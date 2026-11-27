import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, User, ArrowLeft, Shield, Wrench, Stethoscope } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)

  const handleQuickSignIn = (role: 'Admin' | 'Keeper' | 'Veterinarian') => {
    if (role === 'Admin') {
      setUsername('admin_chauncey')
      setPassword('••••••••')
      navigate('/admin/dashboard')
    } else if (role === 'Keeper') {
      setUsername('keeper_alex')
      setPassword('••••••••')
      navigate('/admin/dashboard')
    } else if (role === 'Veterinarian') {
      setUsername('vet_sarah')
      setPassword('••••••••')
      navigate('/vet/dashboard')
    }
  }

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault()
    if (username.toLowerCase().includes('vet')) {
      navigate('/vet/dashboard')
      return
    }
    // For now, route directly into dashboard
    navigate('/admin/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/40 via-white to-gray-50/80 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* ── Top-left Back to Home Button ────────────────────────────── */}
      <div className="absolute top-6 left-6 z-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white border border-transparent hover:border-gray-200/80 shadow-sm shadow-transparent hover:shadow-gray-200/50 transition-all duration-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to home</span>
        </Link>
      </div>

      {/* Subtle decorative background blur */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-emerald-100/30 rounded-full blur-3xl pointer-events-none -z-0" />

      {/* ── Small Container in the Middle ──────────────────────────── */}
      <div className="relative z-10 w-full max-w-[440px]">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-gray-200/60 p-8 sm:p-10">
          {/* Header inside the container */}
          <div className="text-center mb-7">
            <h1 className="font-sora text-3xl font-extrabold tracking-tight text-gray-900 mb-1.5">
              FERONIA
            </h1>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-800 mb-2">
              Wildlife Facility Management
            </p>
            <p className="text-gray-500 text-xs sm:text-sm leading-relaxed max-w-xs mx-auto">
              Sign in to access your animal records, daily operations, breeding, and facility management.
            </p>
          </div>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSignIn}>
            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2"
              >
                Username
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50
                             text-sm text-gray-900 placeholder-gray-400
                             focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:bg-white
                             transition-all duration-200"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 bg-gray-50/50
                             text-sm text-gray-900 placeholder-gray-400
                             focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:bg-white
                             transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Login Session & Forgot Password */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer select-none group">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={() => setRemember(!remember)}
                    className="peer sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded border transition-all duration-200 flex items-center justify-center
                    ${
                      remember
                        ? 'bg-green-900 border-green-900 text-white'
                        : 'border-gray-300 bg-white group-hover:border-gray-400'
                    }`}
                  >
                    {remember && (
                      <svg
                        className="w-2.5 h-2.5 text-white stroke-[3.5]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <span className="text-xs sm:text-sm text-gray-600 group-hover:text-gray-900 transition-colors">
                  Remember login session
                </span>
              </label>

              <a
                href="#forgot-password"
                className="text-xs sm:text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
              >
                Forgot password?
              </a>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-green-900 text-white font-semibold text-sm
                         hover:bg-green-800 active:scale-[0.99]
                         shadow-md shadow-green-900/15 hover:shadow-lg hover:shadow-green-900/25
                         transition-all duration-200 mt-2"
            >
              Sign In
            </button>
          </form>

          {/* Quick Sign-In Buttons (Development Helper) */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                ⚡ Quick Sign-In (Dev)
              </span>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 font-medium px-2 py-0.5 rounded-md">
                1-Click
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickSignIn('Admin')}
                className="flex flex-col items-center justify-center p-2 rounded-xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/50 text-gray-700 hover:text-emerald-800 text-xs font-medium transition-all group"
              >
                <Shield className="w-4 h-4 text-emerald-700 mb-1 group-hover:scale-110 transition-transform" />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickSignIn('Keeper')}
                className="flex flex-col items-center justify-center p-2 rounded-xl border border-gray-200 hover:border-teal-600 hover:bg-teal-50/50 text-gray-700 hover:text-teal-800 text-xs font-medium transition-all group"
              >
                <Wrench className="w-4 h-4 text-teal-700 mb-1 group-hover:scale-110 transition-transform" />
                <span>Keeper</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickSignIn('Veterinarian')}
                className="flex flex-col items-center justify-center p-2 rounded-xl border border-gray-200 hover:border-cyan-600 hover:bg-cyan-50/50 text-gray-700 hover:text-cyan-800 text-xs font-medium transition-all group"
              >
                <Stethoscope className="w-4 h-4 text-cyan-700 mb-1 group-hover:scale-110 transition-transform" />
                <span>Vet</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p className="mt-6 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} FERONIA. All rights reserved.
        </p>
      </div>
    </div>
  )
}
