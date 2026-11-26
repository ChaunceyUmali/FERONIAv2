import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Phone, Mail, MapPin, UserPlus, LogIn } from 'lucide-react'
import Navbar from '../components/layout/Navbar'

// ---------------------------------------------------------------------------
// Add your rotating hero background images here.
// Place files in /public/hero/ and reference them as '/hero/filename.jpg'.
// ---------------------------------------------------------------------------
const heroImages: { src: string; alt: string }[] = [
  { src: '/hero/frieren.jpg', alt: 'Tarantula' },
  // { src: '/hero/snake.jpg',     alt: 'Snake'     },
  // { src: '/hero/lizard.jpg',    alt: 'Lizard'    },
]

// ---------------------------------------------------------------------------
// Hero section with rotating full-background images
// ---------------------------------------------------------------------------
function HeroSection() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (heroImages.length < 2) return
    const id = setInterval(
      () => setCurrent((c) => (c + 1) % heroImages.length),
      5000,
    )
    return () => clearInterval(id)
  }, [])

  return (
    <section
      id="home"
      className="relative min-h-[calc(100vh-64px)] flex items-center overflow-hidden"
    >
      {/* ── Background layer ─────────────────────────────────────────── */}

      {/* Fallback gradient (shown when no images, or as base beneath images) */}
      <div
        className="absolute inset-0 z-0"
        style={{ background: 'linear-gradient(135deg, #f0f7ee 0%, #e8f5e3 40%, #d4edcc 100%)' }}
      />

      {/* Rotating images – each fades in/out over the gradient */}
      {heroImages.map(({ src, alt }, i) => (
        <img
          key={src}
          src={src}
          alt={alt}
          className={`absolute inset-0 z-0 w-full h-full object-cover transition-opacity duration-1000 ${i === current ? 'opacity-100' : 'opacity-0'
            }`}
        />
      ))}

      {/* Dark overlay so text stays readable over any photo */}
      {heroImages.length > 0 && (
        <div className="absolute inset-0 z-0 bg-black/35" />
      )}

      {/* ── Decorative SVG elements (sit above bg, below content) ─────── */}

      {/* Hill wave at the bottom */}
      <svg
        className="absolute bottom-0 left-0 right-0 w-full z-[1] text-green-200/50"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0,160 C240,220 480,80 720,140 C960,200 1200,100 1440,160 L1440,220 L0,220 Z"
        />
      </svg>

      {/* Top-right leaves */}
      <div className="pointer-events-none absolute -top-4 right-0 w-56 h-56 z-[1] opacity-80" aria-hidden="true">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="140" cy="30" rx="55" ry="22" fill="#4ade80" transform="rotate(-30 140 30)" opacity=".8" />
          <ellipse cx="170" cy="60" rx="50" ry="18" fill="#16a34a" transform="rotate(-50 170 60)" opacity=".7" />
          <ellipse cx="150" cy="80" rx="45" ry="16" fill="#86efac" transform="rotate(-15 150 80)" opacity=".6" />
          <line x1="140" y1="30" x2="90" y2="100" stroke="#166534" strokeWidth="2" opacity=".4" />
          <line x1="170" y1="60" x2="100" y2="120" stroke="#166534" strokeWidth="2" opacity=".4" />
        </svg>
      </div>

      {/* Bottom-left leaves */}
      <div className="pointer-events-none absolute bottom-0 left-0 w-44 h-44 z-[1] opacity-60" aria-hidden="true">
        <svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="140" rx="50" ry="20" fill="#4ade80" transform="rotate(20 40 140)" opacity=".7" />
          <ellipse cx="20" cy="110" rx="44" ry="16" fill="#16a34a" transform="rotate(40 20 110)" opacity=".6" />
        </svg>
      </div>

      {/* Dot indicators (bottom-centre) */}
      {heroImages.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {heroImages.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Show image ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === current ? 'w-6 bg-white' : 'w-2 bg-white/50'
                }`}
            />
          ))}
        </div>
      )}

      {/* ── Text content ──────────────────────────────────────────────── */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 py-20">
        <div className="max-w-xl">
          {/* Badge */}
          <span
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase border mb-6
              ${heroImages.length > 0
                ? 'border-white/40 bg-white/20 text-white backdrop-blur-sm'
                : 'border-green-700/40 bg-green-100/60 text-green-800'
              }`}
          >
            🌿 Smart. Organized. Efficient.
          </span>

          {/* Headline */}
          <h1 className="font-sora text-5xl sm:text-6xl font-extrabold leading-tight tracking-tight mb-5">
            <span className={`block ${heroImages.length > 0 ? 'text-white' : 'text-green-900'}`}>
              Manage Wildlife.
            </span>
            <span className={`block ${heroImages.length > 0 ? 'text-amber-300' : 'text-amber-600'}`}>
              Care Better.
            </span>
          </h1>

          {/* Description */}
          <p className={`text-base leading-relaxed mb-9 max-w-md ${heroImages.length > 0 ? 'text-white/85' : 'text-gray-600'}`}>
            FERONIA is an all-in-one management system that helps wildlife facilities
            streamline animal care, manage daily operations, records, and resources
            in one centralized platform.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#features"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-green-900 text-white text-sm font-semibold
                         hover:bg-green-800 hover:gap-3 transition-all duration-200 shadow-md"
            >
              Explore Features <span>→</span>
            </a>
            <a
              href="#about"
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-full border-2 text-sm font-semibold transition-all duration-200
                ${heroImages.length > 0
                  ? 'border-white/60 text-white bg-white/10 backdrop-blur-sm hover:bg-white/20'
                  : 'border-green-900/40 text-green-900 bg-white/50 hover:bg-white hover:border-green-900'
                }`}
            >
              Watch Demo
              <span className="w-6 h-6 rounded-full bg-green-900 text-white flex items-center justify-center text-xs">▶</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Module data for the Overview section
// ---------------------------------------------------------------------------
const modules = [
  {
    icon: <Pencil className="w-7 h-7 text-amber-800" />,
    title: 'Add Records',
    desc: 'Log and maintain complete animal profiles, intake records, and historical data in one place.',
    color: 'from-green-500 to-emerald-600',
  },
  {
    icon: '📅',
    title: 'Plan & Schedule',
    desc: 'Plan breeding programs, medical appointments, and operational schedules with ease.',
    color: 'from-teal-500 to-cyan-600',
  },
  {
    icon: '⚙️',
    title: 'Daily Ops',
    desc: 'Manage feeding, cleaning, enrichment, and other routine facility tasks day-to-day.',
    color: 'from-amber-500 to-orange-500',
  },
  {
    icon: '🔍',
    title: 'Monitor',
    desc: 'Track animal health, enclosure conditions, and resource levels with real-time visibility.',
    color: 'from-blue-500 to-indigo-500',
  },
  {
    icon: '📊',
    title: 'Reports',
    desc: 'Generate detailed reports on animal welfare, inventory usage, task completion, and more.',
    color: 'from-purple-500 to-violet-600',
  },
  {
    icon: '🧠',
    title: 'Decide',
    desc: 'Use data-driven insights and summaries to make informed management decisions confidently.',
    color: 'from-rose-500 to-pink-600',
  },
]

// ---------------------------------------------------------------------------
// Landing Page
// ---------------------------------------------------------------------------
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Navbar />

      <main className="pt-16">
        {/* 1. Hero */}
        <HeroSection />

        {/* 2. Features */}
        <section id="features" className="py-24 px-4 bg-white">
          <div className="max-w-6xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Powerful modules built to elevate wildlife care</h2>
            <p className="text-gray-500 text-lg mb-14 max-w-xl mx-auto">
              FERONIA integrates key facility operations in one platform, helping you manage animal records, enclosures, breeding, tasks, inventory, and veterinary health with ease.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                { icon: '🐾', title: 'Animal Management', desc: 'Maintain complete animal records, including profiles, history, and movement.' },
                { icon: '🏠', title: 'Enclosure', desc: 'Manage enclosure information, conditions, capacity, and maintenance.' },
                { icon: '🧬', title: 'Breeding', desc: 'Track breeding plans, pairings, requirements, and breeding records.' },
                { icon: '✅', title: 'Tasks', desc: 'Assign, monitor, and track daily and routine tasks (e.g., animal care, feeding, cleaning).' },
                { icon: '📦', title: 'Inventory', desc: 'Manage supplies, feeds, medicines, and other facility resources.' },
                { icon: '🩺', title: 'Veterinary Health', desc: 'Record health monitoring, treatments, diagnoses, vaccinations, and medical history.' },
              ].map(({ icon, title, desc }) => (
                <div
                  key={title}
                  className="p-6 rounded-2xl border border-gray-100 bg-gray-50 hover:border-emerald-200
                             hover:bg-emerald-50/50 hover:shadow-md transition-all duration-200 text-left"
                >
                  <div className="text-3xl mb-3">{icon}</div>
                  <h3 className="font-bold text-gray-900 text-lg mb-1">{title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. About */}
        <section id="about" className="py-24 px-4 bg-gradient-to-br from-emerald-50 to-teal-50">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-6">About FERONIA</h2>
            <p className="text-gray-600 text-lg leading-relaxed max-w-2xl mx-auto">
              FERONIA is built by a passionate team dedicated to making powerful tools
              accessible to everyone. Our mission is to empower wildlife facilities
              with smart, intuitive software that just works.
            </p>
          </div>
        </section>

        {/* 4. System Overview — module showcase */}
        <section id="overview" className="py-24 px-4 bg-white">
          <div className="max-w-6xl mx-auto">

            {/* Header */}
            <div className="text-center mb-14">
              <h1 className="font-sora text-1xl sm:text-3xl font-extrabold text-gray-900 mb-4">
                All your facility operations in one system
              </h1>
              <h2 className="text-lg sm:text-xl text-gray-500 font-normal max-w-lg mx-auto leading-relaxed">
                FERONIA connects your data, teams, and daily tasks in a seamless workflow.
              </h2>
            </div>

            {/* Outer container */}
            <div className="rounded-3xl border border-gray-100 bg-gray-50 p-6 sm:p-8 shadow-sm">
              {/* Inner 2×3 grid of module boxes */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 h-140 gap-5">
                {modules.map(({ icon, title, desc, color }) => (
                  <div
                    key={title}
                    className="flex flex-col gap-5 group relative bg-white rounded-2xl p-6 border border-gray-100
                               hover:shadow-lg hover:-translate-y-1 transition-all duration-250 overflow-hidden"
                  >
                    {/* Icon bubble */}
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${color} flex items-center justify-center text-2xl mb-4 shadow-sm`}>
                      {icon}
                    </div>

                    <h3 className="font-bold text-gray-900 text-lg mb-2">{title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Contact */}
        <section id="contact" className="py-20 sm:py-28 px-4 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">

              {/* LEFT — heading, description, contact info */}
              <div>
                {/* Badge */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase bg-green-100 text-green-800 mb-5">
                  Contact Us 🌿
                </span>

                {/* Heading */}
                <h2 className="font-sora text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-gray-900 leading-tight mb-5">
                  We're here to help elevate your facility
                </h2>

                {/* Description */}
                <p className="text-gray-500 text-base leading-relaxed mb-10 max-w-md">
                  Have questions or want to collaborate? Reach out to our wildlife team or request a personalized walkthrough.
                </p>

                {/* Contact info row */}
                <div className="flex flex-wrap gap-6 sm:gap-10">
                  {/* Phone */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-900 text-white flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-medium">Phone</p>
                      <a href="tel:+639280543536" className="text-sm font-bold text-gray-900 hover:text-green-700 transition-colors">
                        +63 928 054 3536
                      </a>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-900 text-white flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-medium">Email</p>
                      <a href="mailto:info@feronia.com" className="text-sm font-bold text-gray-900 hover:text-green-700 transition-colors">
                        info@feronia.com
                      </a>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-900 text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-medium">Location</p>
                      <p className="text-sm font-bold text-gray-900">Philippines</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT — Partner card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-md p-8 sm:p-10">
                <h3 className="text-sm font-extrabold tracking-widest uppercase text-gray-900 mb-3">
                  Partner with FERONIA
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-8">
                  Join wildlife sanctuaries, rescue centers, and conservation facilities worldwide leveraging FERONIA for seamless daily care.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Request Collaboration */}
                  <a
                    href="#request-collaborators"
                    className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-green-900 text-white text-sm font-semibold
                               hover:bg-green-800 transition-all duration-200"
                  >
                    Request Collaboration <span>→</span>
                  </a>

                  {/* Log In */}
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-full border-2 border-gray-300 text-gray-900 text-sm font-semibold
                               hover:border-green-900 hover:text-green-900 transition-all duration-200"
                  >
                    Log In
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-green-950 text-white">
          {/* Main footer content */}
          <div className="max-w-6xl mx-auto px-6 lg:px-8 pt-14 pb-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">

              {/* Col 1 — Brand */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg font-extrabold tracking-tight">FERONIA</span>
                </div>
                <p className="text-xs text-green-300/60 uppercase tracking-widest font-medium mb-5">
                  Wildlife Facility Management
                </p>
                {/* Social icons */}
                <div className="flex items-center gap-2">
                  {['f', '📷', '▶'].map((icon, i) => (
                    <a
                      key={i}
                      href="#"
                      className="w-8 h-8 rounded-full bg-green-800/60 hover:bg-green-700 flex items-center justify-center text-xs text-green-200 transition-colors"
                    >
                      {icon}
                    </a>
                  ))}
                </div>
              </div>

              {/* Col 2 — Modules */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-green-300/80 mb-4">
                  Modules
                </h4>
                <ul className="space-y-2.5">
                  {['Animal & Medical Care', 'Enclosure & Habitat', 'Breeding & Incubation', 'Inventory & Reports'].map((item) => (
                    <li key={item}>
                      <a href="#features" className="text-sm text-green-100/70 hover:text-white transition-colors">
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Col 3 — Support */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-green-300/80 mb-4">
                  Support
                </h4>
                <ul className="space-y-2.5">
                  {['Help Center & Docs', 'User Guides', 'Privacy Policy', 'Terms of Service'].map((item) => (
                    <li key={item}>
                      <a href="#" className="text-sm text-green-100/70 hover:text-white transition-colors">
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Col 4 — Stay Updated */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-green-300/80 mb-4">
                  Stay Updated
                </h4>
                <form className="flex" onSubmit={(e) => e.preventDefault()}>
                  <input
                    type="email"
                    placeholder="Your email"
                    className="flex-1 min-w-0 px-4 py-2.5 rounded-l-full bg-green-900 border border-green-700 text-sm text-white placeholder-green-400/60 focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-r-full bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition-colors"
                  >
                    Join
                  </button>
                </form>
              </div>

            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-green-800/60">
            <div className="max-w-6xl mx-auto px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-green-300/50">
              <p>© {new Date().getFullYear()} FERONIA Wildlife Facility Management System.</p>
              <p>All rights reserved.</p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}
