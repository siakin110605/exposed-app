import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Crosshair, PartyPopper, Sparkles, Star, ThumbsDown, ThumbsUp, TrendingDown } from 'lucide-react'
import { phishabilityScore, riskLevel } from '../services/riskModel.js'
import { explainRecommendation, rankFixes } from '../services/model.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader, SeverityPill } from '../components/ui.jsx'

export default function FixPlan() {
  const {
    findings, attackFindingIds, isSelf, fixedIds, dismissedIds, feedback, score, probability, quizScore, clickChanceWith,
    toggleFixed, dismissFix, restoreDismissed, setFeedback, showToast,
  } = useAppState()

  const plan = rankFixes(findings, fixedIds, attackFindingIds, dismissedIds, quizScore)
  const done = findings.filter((f) => fixedIds.includes(f.id))
  const level = riskLevel(score)

  function markDone(fix) {
    const newScore = phishabilityScore(findings, [...fixedIds, fix.id])
    const newChance = clickChanceWith([...fixedIds, fix.id])
    toggleFixed(fix.id)
    showToast(`Score ${score} → ${newScore}, click chance ${probability}% → ${newChance}%`)
  }

  function vote(fix, value) {
    setFeedback(fix.id, value)
    if (value === 'down' && feedback[fix.id] !== 'down') {
      dismissFix(fix.id)
      showToast('Thanks, we moved it out of your plan')
    } else if (value === 'up' && feedback[fix.id] !== 'up') {
      showToast('Thanks, we will suggest more like this')
    }
  }

  return (
    <>
      <PageHeader title="Fix plan" subtitle="Ranked by people like you and by your predicted risk" />

      <div className="sticky-summary">
        <div className="card">
          <div className="row spread small">
            <span className="muted">Progress</span>
            <span>
              Score <strong style={{ color: level.color }}>{score}</strong> · {done.length} of {findings.length} done
            </span>
          </div>
          <div className="bar" style={{ marginTop: 8 }}>
            <span style={{ width: `${(findings.length ? done.length / findings.length : 1) * 100}%`, background: 'var(--accent)' }} />
          </div>
        </div>
      </div>

      {plan.length === 0 && dismissedIds.length === 0 && (
        <div className="card" style={{ textAlign: 'center' }}>
          <PartyPopper size={36} color="var(--accent)" />
          <h3 style={{ marginTop: 10 }}>{findings.length ? 'Everything is fixed' : 'Nothing to fix'}</h3>
          <p className="small muted">{isSelf ? 'Check yourself again when you post something new or change jobs.' : 'We keep monitoring and will tell you if something new shows up.'}</p>
        </div>
      )}

      {plan.map((fix, i) => (
        <div key={fix.id} className="fix-card">
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <span className="rank">{i + 1}</span>
            <div style={{ flex: 1 }}>
              <Link to={`/exposures/${fix.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                <h3>{fix.fixTitle}</h3>
              </Link>
              <div className="row small muted" style={{ marginTop: 6, gap: 10, flexWrap: 'wrap' }}>
                <SeverityPill severity={fix.severity} />
                <span className="row" style={{ gap: 4 }}><Clock size={13} /> {fix.effort} min</span>
                <span className="row stars-inline" style={{ gap: 3 }}><Star size={13} /> {fix.stars.toFixed(1)}</span>
                {fix.drop > 0 && (
                  <span className="row" style={{ gap: 3, color: 'var(--accent)', fontWeight: 600 }}>
                    <TrendingDown size={13} /> click → {fix.clickAfter}%
                  </span>
                )}
                <span className="muted">−{fix.weight} pts</span>
                {fix.inAttack && (
                  <span className="row" style={{ gap: 4, color: 'var(--high)' }}><Crosshair size={13} /> in attack</span>
                )}
              </div>
            </div>
          </div>

          <div className="why">
            <Sparkles size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span><strong style={{ color: 'var(--text)' }}>Why this is #{i + 1}:</strong> {explainRecommendation(fix)}</span>
          </div>

          <div className="fix-actions">
            <button className="btn btn-primary" onClick={() => markDone(fix)}>
              <CheckCircle2 size={16} /> Done
            </button>
            <Link to={`/exposures/${fix.id}`} className="btn btn-secondary">Details</Link>
            <button
              className={'thumb' + (feedback[fix.id] === 'up' ? ' active' : '')}
              onClick={() => vote(fix, 'up')}
              aria-label="Useful suggestion"
            >
              <ThumbsUp size={16} />
            </button>
            <button className="thumb" onClick={() => vote(fix, 'down')} aria-label="Not relevant to me">
              <ThumbsDown size={16} />
            </button>
          </div>
        </div>
      ))}

      {dismissedIds.length > 0 && (
        <button className="btn btn-secondary" onClick={restoreDismissed} style={{ marginTop: 4 }}>
          Show {dismissedIds.length} hidden suggestion{dismissedIds.length > 1 ? 's' : ''}
        </button>
      )}

      {done.length > 0 && (
        <>
          <h2>Done</h2>
          {done.map((f) => (
            <div key={f.id} className="fix-card done row">
              <CheckCircle2 size={20} color="var(--accent)" />
              <div style={{ flex: 1 }}>
                <h3 style={{ textDecoration: 'line-through' }}>{f.fixTitle}</h3>
                <div className="small muted">−{f.weight} pts</div>
              </div>
              <button className="link-btn" onClick={() => toggleFixed(f.id)}>Undo</button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
