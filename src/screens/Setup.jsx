import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, Lock } from 'lucide-react'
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
  const { profile, saveProfile } = useAppState()
  const [form, setForm] = useState(profile)
  const navigate = useNavigate()

  const canScan = form.name.trim() && form.email.includes('@')

  function startScan() {
    saveProfile(form)
    navigate('/scan')
  }

  return (
    <>
      <PageHeader title="What should we check?" subtitle="The more you add, the more accurate your score." />

      <div className="card row" style={{ marginTop: 16 }}>
        <Info size={18} color="var(--accent)" />
        <span className="small muted">
          The form is pre-filled with a fictional demo person. Any similarity to a real person is a coincidence.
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
        <Lock size={18} color="var(--accent)" />
        <span className="small muted">
          We never ask for passwords. Your details are only used for this scan and you can delete them at any time.
        </span>
      </div>

      <button className="btn btn-primary" onClick={startScan} disabled={!canScan}>
        Scan my exposure
      </button>
    </>
  )
}
