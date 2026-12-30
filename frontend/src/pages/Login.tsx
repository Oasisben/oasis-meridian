import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { session } from '../api'

export default function Login() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (response.ok) {
        session.set((await response.json()).data.token)
        return navigate('/leads')
      }
      setError(response.status < 500 ? 'Wrong email or password.' : 'Could not sign in. Try again.')
    } catch {
      setError('No connection. Try again.')
    }
    setBusy(false)
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center px-6">
      <img src="/mark.png" alt="Oasis Meridian" className="h-10 w-auto justify-self-start" />
      <h1 className="mt-8 font-display text-3xl font-semibold text-white">Team sign in</h1>
      <form onSubmit={logIn} className="mt-8 space-y-6">
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="username" required className="field" />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input name="password" type="password" autoComplete="current-password" required className="field" />
        </label>
        <p aria-live="polite" className="text-sm text-alert empty:hidden">{error}</p>
        <button disabled={busy} className="min-h-14 w-full cursor-pointer rounded-full bg-bone font-medium text-ink transition hover:bg-white active:scale-[0.98] disabled:opacity-60">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
