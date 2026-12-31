import { useCallback, useEffect, useState, type FormEvent } from 'react'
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
  message: string | null
  followUpId: string | null
  reply: string | null
}

interface Summary {
  overdue: number
  escalated: number
  rentAtRisk: number
  saleAtRisk: number
}

const naira = (value: number) =>
  `₦${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`

// Every request from this screen carries the login token
const call = (path: string, method = 'GET', body?: object) =>
  fetch(`/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${session.get()}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })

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

  const [summary, setSummary] = useState<Summary | null>(null)

  const load = useCallback(async () => {
    try {
      const response = await call('/leads')
      if (response.status === 401) {
        session.clear()
        return navigate('/login', { replace: true })
      }
      if (!response.ok) throw new Error()
      setLeads((await response.json()).data.sort(urgency))

      // Managers only: a rep gets 403 here and simply sees no totals
      const totals = await call('/follow-ups/summary')
      setSummary(totals.ok ? (await totals.json()).data : null)
      setError('')
    } catch {
      setError('Could not refresh the leads. Trying again.')
    }
  }, [navigate])

  useEffect(() => {
    const first = setTimeout(load)
    // New enquiries appear on their own, which matters during a live demo
    const timer = setInterval(load, 5000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [load])

  // Runs an action, then refreshes so the screen shows the result at once
  async function act(path: string, method: string, body?: object) {
    const response = await call(path, method, body).catch(() => null)
    if (response?.ok) await load()
    else setError('That did not save. Please try again.')
    return Boolean(response?.ok)
  }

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

      {summary && (
        <section aria-label="Manager summary" className="mt-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ['Overdue', summary.overdue],
              ['Escalated', summary.escalated],
              ['Rent at risk, yearly', naira(summary.rentAtRisk)],
              ['Sales at risk', naira(summary.saleAtRisk)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-mute">{label}</dt>
                <dd key={value} className="animate-reveal font-display text-3xl text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <button onClick={() => act('/follow-ups/skip-day', 'POST')} className="mt-4 min-h-11 cursor-pointer rounded-full border border-bone/30 px-5 text-sm transition hover:border-white active:scale-95">
            Demo: skip 24 hours
          </button>
        </section>
      )}

      <ul className="mt-6 divide-y divide-bone/15">
        {leads?.map((lead) => (
          <li key={lead.id} className={`border-l-2 pl-3 ${lead.isOverdue ? 'border-alert' : 'border-transparent'}`}>
            {/* Tapping a row expands it in place to show why it scored that way */}
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium text-white">{lead.firstName} {lead.lastName}</p>
                  <p className="text-sm text-mute">
                    {lead.repName ?? 'Unassigned'}
                    {lead.preferredLocation && <span className="capitalize"> · {lead.preferredLocation}</span>}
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
                {lead.message && (
                  <blockquote className="mt-3 border-l border-bone/30 pl-3 leading-relaxed">{lead.message}</blockquote>
                )}
                <ul className="mt-3 space-y-1 text-mute">
                  {lead.scoreReasons?.map((r) => <li key={r.reason}>+{r.points} {r.reason}</li>)}
                </ul>
                {lead.followUpId && (
                  <Reply key={lead.reply ? 'drafted' : 'empty'} id={lead.followUpId} draft={lead.reply} act={act} />
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </main>
  )
}

interface ReplyProps {
  id: string
  draft: string | null
  act: (path: string, method: string, body?: object) => Promise<boolean>
}

function Reply({ id, draft, act }: ReplyProps) {
  const [saved, setSaved] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const description = String(new FormData(event.currentTarget).get('reply'))
    const done = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'done'
    setSaved(
      await act(`/follow-ups/${id}`, 'PATCH', { description, ...(done && { status: 'COMPLETED' }) }),
    )
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <label className="block font-medium">
        Reply draft
        <textarea name="reply" rows={4} required defaultValue={draft ?? ''} onChange={() => setSaved(false)}
          placeholder="No draft yet. Write your reply here." className="field" />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        <button value="done" className="min-h-11 cursor-pointer rounded-full bg-bone px-5 font-medium text-ink active:scale-95">
          Mark as replied
        </button>
        <button value="save" className="min-h-11 cursor-pointer rounded-full border border-bone/30 px-5 active:scale-95">
          {saved ? 'Saved ✓' : 'Save edit'}
        </button>
      </div>
    </form>
  )
}
