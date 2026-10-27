import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { findings, sources } from '../data/mockData.js'
import { useAppState } from '../state/AppState.jsx'

const STEP_MS = 900

// fixed blip positions so the radar looks the same every time
const blips = [
  { top: '28%', left: '62%' },
  { top: '58%', left: '24%' },
  { top: '70%', left: '66%' },
  { top: '36%', left: '30%' },
  { top: '20%', left: '44%' },
]

export default function Scan() {
  const [step, setStep] = useState(0)
  const { finishScan, profile } = useAppState()
  const navigate = useNavigate()

  useEffect(() => {
    if (step >= sources.length) {
      finishScan()
      const timer = setTimeout(() => navigate('/home', { replace: true }), 700)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setStep(step + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [step])

  const percent = Math.round((step / sources.length) * 100)

  return (
    <>
      <h1 style={{ textAlign: 'center', marginTop: 20 }}>Scanning…</h1>
      <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>
        Looking up public information about {profile.name.split(' ')[0]}
      </p>

      <div className="scan-radar">
        {blips.slice(0, step).map((b, i) => (
          <span key={i} className="blip" style={b} />
        ))}
        <span className="percent">{percent}%</span>
      </div>

      <div className="card">
        {sources.map((s, i) => {
          const count = findings.filter((f) => f.source === s.id).length
          const done = i < step
          return (
            <div key={s.id} className={'scan-step' + (done ? ' done' : '')}>
              {done ? (
                <CheckCircle2 size={18} color="var(--accent)" />
              ) : (
                <Loader2 size={18} className={i === step ? 'spin' : ''} />
              )}
              {s.label}
              {done && <span className="found">{count} found</span>}
            </div>
          )
        })}
      </div>
    </>
  )
}
