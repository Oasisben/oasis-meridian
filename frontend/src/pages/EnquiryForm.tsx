import { useState, type FormEvent } from 'react'

type Status = 'idle' | 'sending' | 'sent'
type Errors = Record<string, string>

const contactFields = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name', type: 'text', required: true },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name', type: 'text', required: true },
  { name: 'phone', label: 'Phone or WhatsApp number', autoComplete: 'tel', type: 'tel', required: true },
  { name: 'email', label: 'Email (optional)', autoComplete: 'email', type: 'email', required: false },
]

export default function EnquiryForm() {
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState('')

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    // Feedback appears at once, before the server replies
    setStatus('sending')
    setErrors({})
    setFailure('')

    try {
      const response = await fetch('/api/v1/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (response.ok) return setStatus('sent')

      if (response.status === 400) {
        const body: { errors?: { path: string[]; message: string }[] } = await response.json()
        setErrors(Object.fromEntries((body.errors ?? []).map((e) => [e.path[0], e.message])))
        setFailure('Check the highlighted fields.')
      } else {
        setFailure('Your enquiry was not sent. Please try again.')
      }
    } catch {
      setFailure('No connection. Check your internet and try again.')
    }
    setStatus('idle')
  }

  const describe = (name: string) => ({
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  })
  const errorText = (name: string) =>
    errors[name] && (
      <p id={`${name}-error`} className="mt-1 text-sm text-alert">{errors[name]}</p>
    )

  return (
    <div className="mx-auto grid min-h-dvh max-w-5xl content-start gap-12 px-6 py-8 lg:grid-cols-[1fr_1.1fr] lg:content-center lg:gap-24">
      <header>
        <div className="flex items-center gap-3">
          <img src="/mark.png" alt="" className="h-9 w-auto" />
          <span className="font-display text-lg font-medium tracking-wide text-white">OASIS MERIDIAN</span>
        </div>
        <h1 className="mt-12 font-display text-4xl leading-tight font-semibold text-white sm:text-5xl">
          What are you looking for?
        </h1>
        <p className="mt-4 max-w-sm leading-relaxed text-mute">
          Write it the way you would say it. A property representative will follow up.
        </p>
      </header>

      <main>
        {status === 'sent' ? (
          <div role="status" className="animate-reveal">
            <div className="grid size-16 animate-confirm place-items-center rounded-full bg-bone text-ink">
              <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="mt-8 font-display text-2xl font-semibold text-white">Enquiry sent</h2>
            <p className="mt-2 text-mute">We have your message and will contact you on your number.</p>
            <button onClick={() => setStatus('idle')} className="mt-8 min-h-11 cursor-pointer underline underline-offset-4">
              Send another enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-6">
            <div>
              <label htmlFor="message" className="text-sm font-medium">Your enquiry</label>
              <textarea id="message" name="message" rows={4} required minLength={10} maxLength={2000}
                placeholder="A 2 bedroom flat to rent in Gwarinpa, about 3m a year, moving next month"
                className="field resize-none" {...describe('message')} />
              {errorText('message')}
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {contactFields.map(({ label, ...field }) => (
                <div key={field.name}>
                  <label htmlFor={field.name} className="text-sm font-medium">{label}</label>
                  <input id={field.name} {...field} className="field" {...describe(field.name)} />
                  {errorText(field.name)}
                </div>
              ))}
            </div>

            <p aria-live="polite" className="text-sm text-alert empty:hidden">{failure}</p>

            <button disabled={status === 'sending'}
              className="relative grid min-h-14 w-full cursor-pointer place-items-center rounded-full bg-bone font-medium text-ink transition hover:bg-white active:scale-[0.98] disabled:cursor-wait">
              {/* Label and spinner crossfade with a blur */}
              <span className={`col-start-1 row-start-1 transition duration-200 ${status === 'sending' ? 'opacity-0 blur-sm' : ''}`}>
                Send enquiry
              </span>
              <span aria-hidden className={`col-start-1 row-start-1 transition duration-200 ${status === 'sending' ? '' : 'opacity-0 blur-sm'}`}>
                <span className="block size-6 animate-spin rounded-full border-2 border-ink/20 border-t-ink" />
              </span>
            </button>
            <p className="text-center text-xs text-mute">This is a demonstration. Please use made-up details.</p>
          </form>
        )}
      </main>
    </div>
  )
}
