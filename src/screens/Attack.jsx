import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronRight, Flag, MousePointerClick } from 'lucide-react'
import { redFlags } from '../data/mockData.js'
import { selfRedFlags } from '../data/selfCheck.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader } from '../components/ui.jsx'

export default function Attack() {
  const { findings, attackEmail, isSelf, fixedIds, probability } = useAppState()
  const [view, setView] = useState('email')
  const [selected, setSelected] = useState(null)
  const [touched, setTouched] = useState(false)
  const flags = isSelf ? selfRedFlags : redFlags

  const selectedFinding = findings.find((f) => f.id === selected)
  const usedCount = new Set(attackEmail.paragraphs.flat().filter((p) => p.finding).map((p) => p.finding)).size
  const stillOpen = new Set(
    attackEmail.paragraphs.flat().filter((p) => p.finding && !fixedIds.includes(p.finding)).map((p) => p.finding)
  ).size

  return (
    <>
      <PageHeader title="Your attack" subtitle={isSelf ? 'How a phishing email could use what you told us' : 'A phishing email built only from what we found about you'} />

      <div className="segmented">
        <button className={view === 'email' ? 'active' : ''} onClick={() => setView('email')}>
          The email
        </button>
        <button className={view === 'flags' ? 'active' : ''} onClick={() => setView('flags')}>
          How to spot it
        </button>
      </div>

      {view === 'email' ? (
        <>
          <div className="row small muted" style={{ marginBottom: 10 }}>
            <MousePointerClick size={15} style={{ flexShrink: 0 }} />
            {usedCount === 0
              ? 'Nothing about you is public, so only a generic email is left'
              : isSelf
                ? 'The attacker would fill in the red parts. Tap one to see why'
                : 'Tap a red part to see where it came from'}
          </div>

          <div className="email">
            <div className="email-head">
              <div className="from">{attackEmail.fromName}</div>
              <div className="addr">&lt;{attackEmail.fromAddress}&gt; to me</div>
              <div className="subject">{attackEmail.subject}</div>
            </div>
            <div className={touched ? 'email-body' : 'email-body untouched'}>
              {attackEmail.paragraphs.map((parts, i) => (
                <p key={i}>
                  {parts.map((part, j) => {
                    if (!part.finding) return <span key={j}>{part.text}</span>
                    const classes = ['hl']
                    if (fixedIds.includes(part.finding)) classes.push('neutralised')
                    if (selected === part.finding) classes.push('selected')
                    return (
                      <span
                        key={j}
                        className={classes.join(' ')}
                        style={isSelf ? { whiteSpace: 'nowrap' } : undefined}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setTouched(true)
                          setSelected(selected === part.finding ? null : part.finding)
                        }}
                      >
                        {part.text}
                      </span>
                    )
                  })}
                </p>
              ))}
              <p>
                <span className="fake-link" onClick={() => setView('flags')}>{attackEmail.link}</span>
              </p>
              <p style={{ whiteSpace: 'pre-line', color: '#5a6578' }}>{attackEmail.signoff}</p>
            </div>
          </div>

          {selectedFinding && (
            <div className="card annotation">
              <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
                {fixedIds.includes(selectedFinding.id) ? 'FIXED, THE ATTACKER LOSES THIS DETAIL' : 'WHERE THIS CAME FROM'}
              </div>
              <h3>{selectedFinding.title}</h3>
              <p className="small muted" style={{ margin: '6px 0 10px' }}>{selectedFinding.found}</p>
              <Link to={`/exposures/${selectedFinding.id}`} className="link-btn row" style={{ textDecoration: 'none' }}>
                {fixedIds.includes(selectedFinding.id) ? 'View exposure' : 'Fix this exposure'} <ChevronRight size={15} />
              </Link>
            </div>
          )}

          <div className="stat-grid" style={{ marginTop: 14 }}>
            <div className="stat">
              <div className="label">Predicted click chance</div>
              <div className="num" style={{ color: probability > 50 ? 'var(--high)' : 'var(--accent)' }}>{probability}%</div>
            </div>
            <div className="stat">
              <div className="label">Personal details used</div>
              <div className="num">{stillOpen} / {usedCount}</div>
              <div className="hint">drops as you fix them</div>
            </div>
          </div>

          <div className="card row" style={{ marginTop: 12 }}>
            <AlertTriangle size={18} color="var(--medium)" style={{ flexShrink: 0 }} />
            <span className="small muted">
              This is a simulation for awareness only. Exposed never sends this email to anyone.
            </span>
          </div>
        </>
      ) : (
        <>
          {flags.map((flag, i) => (
            <div key={flag.title} className="card">
              <div className="row">
                <span className="source-icon sev-high">
                  <Flag size={18} />
                </span>
                <div>
                  <div className="small muted">Red flag {i + 1}</div>
                  <h3>{flag.title}</h3>
                </div>
              </div>
              <p className="small muted" style={{ margin: '10px 0 0' }}>{flag.detail}</p>
            </div>
          ))}
          <Link to="/fixes" className="btn btn-primary" style={{ marginTop: 16 }}>
            Make this email harder to write
          </Link>
        </>
      )}
    </>
  )
}
