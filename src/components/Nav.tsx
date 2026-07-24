'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const links = [
  { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { href: '/food-log', label: 'Food Log', icon: '🥗' },
  { href: '/metrics', label: 'Metrics', icon: '📊' },
  { href: '/history', label: 'History', icon: '📈' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
]

export function Nav({ userName }: { userName?: string | null }) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 min-h-screen bg-white border-r border-green-100 px-4 py-6 fixed left-0 top-0 z-10">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">N</span>
          </div>
          <span className="font-bold text-gray-900">NutriTrack</span>
        </div>

        <nav className="flex-1 flex flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                pathname === link.href
                  ? 'bg-green-600 text-white'
                  : 'text-gray-600 hover:bg-green-50 hover:text-green-700'
              )}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-4 border-t border-gray-100">
          <div className="px-3 py-2 text-sm text-gray-600 mb-2 truncate">
            {userName || 'User'}
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <span>🚪</span> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-10 px-2 pb-safe">
        <div className="flex items-center justify-around py-2">
          {links.slice(0, 5).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-colors',
                pathname === link.href ? 'text-green-600' : 'text-gray-400'
              )}
            >
              <span className="text-xl">{link.icon}</span>
              <span className="text-xs font-medium">{link.label.split(' ')[0]}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  )
}
