import { Navigate, useParams } from 'react-router-dom'
import { CheckCircle2, Clock, Crosshair, Eye, RotateCcw } from 'lucide-react'
import { sources } from '../data/mockData.js'
import { phishabilityScore } from '../services/riskModel.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader, SeverityPill, SourceIcon } from '../components/ui.jsx'

export default function ExposureDetail() {
  const { id } = useParams()
  const { findings, attackFindingIds, isSelf, fixedIds, toggleFixed, score, probability, clickChanceWith, showToast } = useAppState()
  const finding = findings.find((f) => f.id === id)
  if (!finding) return <Navigate to="/exposures" replace />

  const fixed = fixedIds.includes(finding.id)
  const source = sources.find((s) => s.id === finding.source)

  function handleToggle() {
    if (!fixed) {
      const newScore = phishabilityScore(findings, [...fixedIds, finding.id])
      showToast(`Nice! Score ${score} → ${newScore}, click chance ${probability}% → ${clickChanceWith([...fixedIds, finding.id])}%`)
    }
    toggleFixed(finding.id)
  }

  return (
    <>
      <PageHeader title="" back />

      <div className="row" style={{ marginTop: 4 }}>
        <SourceIcon source={finding.source} severity={fixed ? 'fixed' : finding.severity} size={22} />
        <div>
          <SeverityPill severity={fixed ? 'fixed' : finding.severity} />
          <div className="small muted" style={{ marginTop: 4 }}>{isSelf ? 'Your answer' : source.label} · {finding.category}</div>
        </div>
      </div>
      <h1 style={{ fontSize: 22, marginTop: 14 }}>{finding.title}</h1>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="row small muted" style={{ marginBottom: 8, fontWeight: 600 }}>
          <Eye size={15} /> {isSelf ? 'WHAT YOU TOLD US' : 'WHAT IS PUBLIC'}
        </div>
        <div className="mono small" style={{ lineHeight: 1.6 }}>{finding.found}</div>
      </div>

      <h2>How an attacker would use it</h2>
      <p className="muted small" style={{ marginTop: 0 }}>{finding.howUsed}</p>

      {attackFindingIds.includes(finding.id) && (
        <div className="card row" style={{ borderColor: 'rgba(255, 92, 108, 0.4)' }}>
          <Crosshair size={18} color="var(--high)" />
          <span className="small">This detail is used in your simulated attack email.</span>
        </div>
      )}

      <h2>How to fix it</h2>
      <div className="card">
        {finding.fixSteps.map((step, i) => (
          <div key={i} className="row small" style={{ alignItems: 'flex-start', marginBottom: 10 }}>
            <span className="rank">{i + 1}</span>
            <span style={{ paddingTop: 4 }}>{step}</span>
          </div>
        ))}
        <div className="row small muted" style={{ marginTop: 4 }}>
          <Clock size={14} /> About {finding.effort} min · removes {finding.weight} points
        </div>
        {!fixed && (
          <div className="small muted" style={{ marginTop: 6 }}>
            Predicted click chance after this fix:{' '}
            <strong style={{ color: 'var(--text)' }}>{probability}% → {clickChanceWith([...fixedIds, finding.id])}%</strong>
          </div>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <button className={'btn ' + (fixed ? 'btn-secondary' : 'btn-primary')} onClick={handleToggle}>
          {fixed ? <RotateCcw size={18} /> : <CheckCircle2 size={18} />}
          {fixed ? 'Mark as not fixed' : 'I fixed this'}
        </button>
      </div>
    </>
  )
}
