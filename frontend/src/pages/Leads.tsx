import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { session } from '../api'

interface Lead {
  id: string
  firstName: string
  lastName: string
  phone: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | null
  score: number | null
  scoreReasons: { points: number; reason: string }[] | null
  preferredLocation: string | null
  repName: string | null
  dueAt: string | null
  isOverdue: boolean
  isEscalated: boolean
}

function deadline(dueAt: string | null, overdue: boolean) {
  if (!dueAt) return 'No follow-up due'
  const hours = Math.abs(new Date(dueAt).getTime() - Date.now()) / 36e5
  const time = hours < 1 ? `${Math.ceil(hours * 60)} min` : `${Math.round(hours)} h`
  return overdue ? `${time} overdue` : `Reply in ${time}`
}

// Overdue first, then the nearest deadline
const urgency = (a: Lead, b: Lead) =>
  Number(b.isOverdue) - Number(a.isOverdue) || (a.dueAt ?? '9').localeCompare(b.dueAt ?? '9')

export default function Leads() {
  const navigate = useNavigate()
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/v1/leads', {
          headers: { Authorization: `Bearer ${session.get()}` },
        })
        if (response.status === 401) {
          session.clear()
          return navigate('/login', { replace: true })
        }
        if (!response.ok) throw new Error()
        setLeads((await response.json()).data.sort(urgency))
        setError('')
      } catch {
        setError('Could not refresh the leads. Trying again.')
      }
    }

    load()
    // New enquiries appear on their own, which matters during a live demo
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [navigate])

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/mark.png" alt="" className="h-8 w-auto" />
          <h1 className="font-display text-2xl font-semibold text-white">Leads</h1>
        </div>
        <button onClick={() => { session.clear(); navigate('/login') }} className="min-h-11 cursor-pointer text-sm text-mute hover:text-white">
          Sign out
        </button>
      </header>

      <p aria-live="polite" className="mt-4 text-sm text-alert empty:hidden">{error}</p>
      {leads === null && !error && <p className="mt-8 text-mute">Loading leads…</p>}
      {leads?.length === 0 && <p className="mt-8 text-mute">No leads yet. New enquiries will appear here.</p>}

      <ul className="mt-6 divide-y divide-bone/15">
        {leads?.map((lead) => (
          <li key={lead.id}>
            {/* Tapping a row expands it in place to show why it scored that way */}
            <details className="group">
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 py-4 ${lead.isOverdue ? 'border-l-2 border-alert pl-3' : ''}`}>
                <div>
                  <p className="font-medium text-white">{lead.firstName} {lead.lastName}</p>
                  <p className="text-sm text-mute">
                    {[lead.repName ?? 'Unassigned', lead.preferredLocation].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-display text-sm ${lead.priority === 'HIGH' ? 'text-white' : 'text-mute'}`}>
                    {lead.priority ? `${lead.priority} ${lead.score}` : 'NEEDS REVIEW'}
                  </p>
                  <p className={`text-sm ${lead.isOverdue ? 'text-alert' : 'text-mute'}`}>
                    {deadline(lead.dueAt, lead.isOverdue)}
                    {lead.isEscalated && ' · Escalated'}
                  </p>
                </div>
              </summary>
              <div className="animate-reveal pb-4 text-sm">
                <a href={`tel:${lead.phone}`} className="underline underline-offset-4">{lead.phone}</a>
                <ul className="mt-3 space-y-1 text-mute">
                  {lead.scoreReasons?.map((r) => <li key={r.reason}>+{r.points} {r.reason}</li>)}
                </ul>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </main>
  )
}
