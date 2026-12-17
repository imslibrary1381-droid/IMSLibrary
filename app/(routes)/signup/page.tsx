'use client'

import { useState } from 'react'

export default function CreateUserPage() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    contact: '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong')
      } else {
        setMessage(`✅ User "${data.user.username}" created successfully!`)
        setForm({ username: '', email: '', password: '', contact: '' })
      }
    } catch (err) {
      setError('Network error. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const fieldStyle: React.CSSProperties = {
    background: 'var(--color-surface-raised)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-ink)',
  }

  const focusField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = 'var(--color-primary)'
    e.currentTarget.style.boxShadow = '0 0 0 3px var(--color-primary-tint)'
  }
  const blurField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = 'var(--color-border)'
    e.currentTarget.style.boxShadow = 'none'
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center p-6"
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
          className="text-2xl font-bold mb-6"
          style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display, inherit)' }}
        >
          Create New User
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Username *
            </label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              required
              className="w-full rounded-[var(--radius-md)] px-4 py-2 focus:outline-none transition-colors"
              style={fieldStyle}
              onFocus={focusField}
              onBlur={blurField}
              placeholder="e.g. john_doe"
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Email *
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full rounded-[var(--radius-md)] px-4 py-2 focus:outline-none transition-colors"
              style={fieldStyle}
              onFocus={focusField}
              onBlur={blurField}
              placeholder="john@example.com"
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Password *
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              className="w-full rounded-[var(--radius-md)] px-4 py-2 focus:outline-none transition-colors"
              style={fieldStyle}
              onFocus={focusField}
              onBlur={blurField}
              placeholder="••••••••"
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              Contact
            </label>
            <input
              name="contact"
              value={form.contact}
              onChange={handleChange}
              className="w-full rounded-[var(--radius-md)] px-4 py-2 focus:outline-none transition-colors"
              style={fieldStyle}
              onFocus={focusField}
              onBlur={blurField}
              placeholder="+92 300 0000000"
            />
          </div>

          {error && (
            <p className="text-sm" style={{ color: 'var(--color-error, #C0483C)' }}>
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm" style={{ color: 'var(--color-success, #3F8F5F)' }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full font-semibold py-2 px-4 rounded-[var(--radius-pill)] transition disabled:opacity-50"
            style={{ background: 'var(--color-ink)', color: 'var(--color-surface)' }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = 'var(--color-primary-dark)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-ink)'
            }}
          >
            {loading ? 'Creating...' : 'Signup'}
          </button>
        </form>
      </div>
    </main>
  )
}