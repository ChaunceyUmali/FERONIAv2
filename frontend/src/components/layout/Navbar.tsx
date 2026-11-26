import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const navLinks = [
  { label: 'Home', href: '#home', id: 'home' },
  { label: 'Features', href: '#features', id: 'features' },
  { label: 'About Us', href: '#about', id: 'about' },
  { label: 'System Overview', href: '#overview', id: 'overview' },
  { label: 'Contact Us', href: '#contact', id: 'contact' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('Home')

  useEffect(() => {
    const handleScroll = () => {
      // If user has scrolled to the very bottom of the page, highlight the last section
      const isAtBottom =
        window.innerHeight + Math.round(window.scrollY) >=
        document.documentElement.scrollHeight - 60

      if (isAtBottom) {
        setActive(navLinks[navLinks.length - 1].label)
        return
      }

      // 150px threshold gives comfortable headroom under the 64px fixed navbar
      const threshold = 150

      for (let i = navLinks.length - 1; i >= 0; i--) {
        const section = document.getElementById(navLinks[i].id)
        if (section) {
          const rect = section.getBoundingClientRect()
          if (rect.top <= threshold) {
            setActive(navLinks[i].label)
            return
          }
        }
      }

      // Default back to top section
      setActive(navLinks[0].label)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial check on load

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Brand */}
          <a href="#home" className="flex items-center gap-2 group" onClick={() => setActive('Home')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
              <span className="text-white font-black text-sm tracking-tight">F</span>
            </div>
            <span className="text-xl font-extrabold tracking-tight text-gray-900 group-hover:text-emerald-600 transition-colors">
              FERONIA
            </span>
          </a>

          {/* Desktop Nav Links */}
          <ul className="hidden md:flex items-center gap-1">
            {navLinks.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  onClick={() => setActive(label)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    ${active === label
                      ? 'text-emerald-700 bg-emerald-50'
                      : 'text-gray-600 hover:text-emerald-700 hover:bg-emerald-50'
                    }`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>

          {/* Login Button */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2 text-sm font-semibold rounded-lg border-2 border-emerald-600 text-emerald-700
                         hover:bg-emerald-600 hover:text-white transition-all duration-200"
            >
              Log In
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span className={`block w-5 h-0.5 bg-current transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-1.5' : ''}`} />
            <span className={`block w-5 h-0.5 bg-current mt-1 transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-5 h-0.5 bg-current mt-1 transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-1.5' : ''}`} />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${menuOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'
          }`}
      >
        <div className="px-4 pb-4 pt-2 border-t border-gray-100 bg-white space-y-1">
          {navLinks.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              onClick={() => { setActive(label); setMenuOpen(false) }}
              className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${active === label
                  ? 'text-emerald-700 bg-emerald-50'
                  : 'text-gray-600 hover:text-emerald-700 hover:bg-emerald-50'
                }`}
            >
              {label}
            </a>
          ))}
          <div className="pt-2">
            <Link
              to="/login"
              className="block w-full text-center px-4 py-2.5 rounded-lg border-2 border-emerald-600 text-emerald-700
                         font-semibold text-sm hover:bg-emerald-600 hover:text-white transition-all duration-200"
            >
              Log In
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}
