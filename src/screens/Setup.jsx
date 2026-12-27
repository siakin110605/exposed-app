import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Info, Lock, UserCheck } from 'lucide-react'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader } from '../components/ui.jsx'

const fields = [
  { key: 'name', label: 'Full name', placeholder: 'e.g. Daphne Kalogirou' },
  { key: 'email', label: 'Personal email', placeholder: 'you@example.com' },
  { key: 'instagram', label: 'Instagram (optional)', placeholder: '@username' },
  { key: 'linkedin', label: 'LinkedIn (optional)', placeholder: 'linkedin.com/in/...' },
  { key: 'github', label: 'GitHub (optional)', placeholder: 'github.com/...' },
]

export default function Setup() {
  const { profile, startDemo } = useAppState()
  const [form, setForm] = useState(profile)
  const navigate = useNavigate()

  const canScan = form.name.trim() && form.email.includes('@')

  function startScan() {
    startDemo(form)
    navigate('/scan')
  }

  return (
    <>
      <PageHeader title="What should we check?" subtitle="Your own exposure, or a demo scan" />

      <Link to="/self-check" className="list-item" style={{ marginTop: 16, borderColor: 'var(--accent)' }}>
        <UserCheck size={22} color="var(--accent)" />
        <div className="grow">
          <h3>Check yourself</h3>
          <div className="meta">Answer 8 questions and get your own prediction and fix plan</div>
        </div>
        <ChevronRight size={18} />
      </Link>

      <h2>Or try the demo scan</h2>
      <div className="card row">
        <Info size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
        <span className="small muted">
          The scan is simulated and always shows the results of a fictional demo person. Any similarity to a real person is a coincidence.
        </span>
      </div>

      <div style={{ marginTop: 20 }}>
        {fields.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={f.key}>{f.label}</label>
            <input
              id={f.key}
              className="input"
              value={form[f.key]}
              placeholder={f.placeholder}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
          </div>
        ))}
      </div>

      <div className="card row" style={{ marginBottom: 18 }}>
        <Lock size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
        <span className="small muted">
          We never ask for passwords. Your details are only used for this scan and you can delete them at any time.
        </span>
      </div>

      <button className="btn btn-primary" onClick={startScan} disabled={!canScan}>
        Run the demo scan
      </button>
    </>
  )
}
