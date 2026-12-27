import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { selfQuestions } from '../data/selfCheck.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader } from '../components/ui.jsx'

export default function SelfCheck() {
  const { answers: saved, selfName, startSelfCheck } = useAppState()
  const [answers, setAnswers] = useState(saved ?? {})
  const [name, setName] = useState(selfName)
  const navigate = useNavigate()

  // a question that depends on another one is only asked after a yes
  const visible = selfQuestions.filter((q) => !q.needs || answers[q.needs])
  const answered = visible.filter((q) => answers[q.id] !== undefined).length
  const ready = answered === visible.length

  function finish() {
    const complete = Object.fromEntries(
      selfQuestions.map((q) => [q.id, visible.includes(q) ? answers[q.id] : false])
    )
    startSelfCheck(complete, name.trim())
    navigate('/home', { replace: true })
  }

  return (
    <>
      <PageHeader title="Check yourself" subtitle={`${selfQuestions.length} short questions about what is public`} back />

      <div className="card row" style={{ margin: '16px 0' }}>
        <Lock size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
        <span className="small muted">
          Your answers stay on this device. We never ask for the details themselves, only if they are public.
        </span>
      </div>

      <div className="field">
        <label htmlFor="self-name">First name (optional)</label>
        <input id="self-name" className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      </div>

      {visible.map((q) => {
        const options = q.type === 'count'
          ? Array.from({ length: q.max + 1 }, (_, n) => ({ value: n, label: n === q.max ? `${n}+` : String(n) }))
          : [{ value: false, label: 'No' }, { value: true, label: 'Yes' }]
        return (
          <div key={q.id} className="card" role="group" aria-labelledby={`q-${q.id}`} style={{ marginBottom: 12 }}>
            <h3 id={`q-${q.id}`}>{q.question}</h3>
            <p className="small muted" style={{ margin: '6px 0 12px' }}>{q.hint}</p>
            <div className="self-options">
              {options.map((o) => (
                <button
                  key={o.label}
                  className={'chip' + (answers[q.id] === o.value ? ' active' : '')}
                  aria-pressed={answers[q.id] === o.value}
                  onClick={() => setAnswers({ ...answers, [q.id]: o.value })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )
      })}

      <button className="btn btn-primary" onClick={finish} disabled={!ready}>
        {ready ? 'See my result' : `${answered} of ${visible.length} answered`}
      </button>
    </>
  )
}
