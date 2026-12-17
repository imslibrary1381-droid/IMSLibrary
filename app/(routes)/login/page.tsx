'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // 🎯 Get callbackUrl from URL query params, default fallback to '/createbook'
  const callbackUrl = searchParams.get('callbackUrl') || '/'

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login failed')
        setLoading(false)
        return
      }

      // 🎯 Redirect to the dynamic callback page path instead of a static page route
      router.push(callbackUrl)
      router.refresh()
    } catch (err) {
      setError('Network error. Is the server running?')
      setLoading(false)
    }
  }

  return (
    <main
      className="h-[calc(100vh-76px)] flex items-center justify-center p-6"
      style={{ background: 'var(--color-paper)' }}
    >
      <div
        className="rounded-[var(--radius-lg)] w-full max-w-md p-8"
        style={{
          background: 'var(--color-surface)',
          border: '1.5px solid var(--color-border)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <h1
          className="text-2xl font-bold mb-1"
          style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display, inherit)' }}
        >
          Welcome back
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--color-ink-soft)' }}>
          Login to access your library
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-wide mb-1.5"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Email
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full text-sm rounded-[var(--radius-md)] px-3.5 py-2.5 focus:outline-none transition-colors"
              style={{
                background: 'var(--color-surface-raised)',
                border: '1.5px solid var(--color-border)',
                color: 'var(--color-ink)',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-primary)'
                e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-primary-tint)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-wide mb-1.5"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Password
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              className="w-full text-sm rounded-[var(--radius-md)] px-3.5 py-2.5 focus:outline-none transition-colors"
              style={{
                background: 'var(--color-surface-raised)',
                border: '1.5px solid var(--color-border)',
                color: 'var(--color-ink)',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-primary)'
                e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-primary-tint)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm" style={{ color: 'var(--color-error, #C0483C)' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full font-semibold text-sm py-2.5 rounded-[var(--radius-pill)] transition disabled:opacity-50"
            style={{ background: 'var(--color-ink)', color: 'var(--color-surface)' }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = 'var(--color-primary-dark)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-ink)'
            }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
          <button
          type="button"
                    onClick={() => {
                      const currentPath = window.location.pathname;
                      router.push(`/signup`);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 active:scale-95 whitespace-nowrap"
                    style={{
                      color: "var(--color-primary)",
                      background: "var(--color-primary-tint)",
                      border: "1.5px solid var(--color-primary-tint)",
                    }}>
            Dont have Account
          </button>
        </form>
      </div>
    </main>
  )
}

// 🎯 Export with Suspense wrapper to safely use useSearchParams() hooks in Next.js Client Components
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen flex items-center justify-center p-6"
          style={{ background: 'var(--color-paper)' }}
        >
          <div
            className="w-full max-w-md p-8 rounded-[var(--radius-lg)] animate-pulse h-[340px]"
            style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
          />
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  )
}