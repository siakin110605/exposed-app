import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronRight, Crosshair, Info, TrendingUp } from 'lucide-react'
import { alerts, findings, peerAverage, scoreHistory } from '../data/mockData.js'
import { clickProbability, forecast, phishabilityScore, rankFixes } from '../services/riskModel.js'
import { attackFindingIds, useAppState } from '../state/AppState.jsx'
import { BottomSheet, PageHeader, ScoreGauge, TrendChart } from '../components/ui.jsx'

const categories = ['Credentials', 'Work', 'Contact', 'Location', 'Personal']

export default function Home() {
  const { profile, score, probability, fixedIds } = useAppState()
  const [infoOpen, setInfoOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)

  const openFindings = findings.filter((f) => !fixedIds.includes(f.id))
  const topThree = rankFixes(findings, fixedIds, attackFindingIds).slice(0, 3)
  const projectedScore = phishabilityScore(findings, [...fixedIds, ...topThree.map((f) => f.id)])
  const history = [...scoreHistory.slice(0, -1), { label: 'Oct', score }]
  const categoryTotal = (c, list) => list.filter((f) => f.category === c).reduce((s, f) => s + f.weight, 0)
  const maxCategory = Math.max(...categories.map((c) => categoryTotal(c, findings)))

  return (
    <>
      <PageHeader
        title={`Hi, ${profile.name.split(' ')[0]}`}
        subtitle="Last scan: today, 09:30"
        action={
          <button className="icon-btn" onClick={() => setAlertOpen(true)} aria-label="Notifications">
            <Bell size={18} />
          </button>
        }
      />

      {fixedIds.length === 0 && (
        <button className="alert-banner" style={{ width: '100%', textAlign: 'left' }} onClick={() => setAlertOpen(true)}>
          <Bell size={18} color="var(--high)" />
          <span style={{ flex: 1 }}>
            <strong>{alerts[0].title}.</strong> {alerts[0].body}
          </span>
          <ChevronRight size={16} />
        </button>
      )}

      <div className="card" style={{ marginTop: 14, textAlign: 'center' }}>
        <div className="row spread">
          <span className="small muted" style={{ fontWeight: 600 }}>PHISHABILITY SCORE</span>
          <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setInfoOpen(true)} aria-label="What is this score">
            <Info size={15} />
          </button>
        </div>
        <ScoreGauge score={score} />
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          Average for people your age: <strong style={{ color: 'var(--text)' }}>{peerAverage}</strong>
        </p>
      </div>

      <div className="stat-grid" style={{ marginTop: 12 }}>
        <div className="stat">
          <div className="label">Predicted click chance</div>
          <div className="num" style={{ color: probability > 50 ? 'var(--high)' : 'var(--accent)' }}>{probability}%</div>
          <div className="hint">for an email written for you, ±6%</div>
        </div>
        <div className="stat">
          <div className="label">Open exposures</div>
          <div className="num">{openFindings.length}</div>
          <div className="hint">{findings.length - openFindings.length} fixed so far</div>
        </div>
      </div>

      {topThree.length > 0 && (
        <Link to="/fixes" className="list-item" style={{ marginTop: 12, borderColor: 'var(--accent)' }}>
          <TrendingUp size={22} color="var(--accent)" />
          <div className="grow">
            <h3>Fix the top {topThree.length} to drop to {projectedScore}</h3>
            <div className="meta">
              Predicted click chance {probability}% → {clickProbability(projectedScore)}%, about{' '}
              {topThree.reduce((s, f) => s + f.effort, 0)} min
            </div>
          </div>
          <ChevronRight size={18} />
        </Link>
      )}

      <Link to="/attack" className="list-item">
        <Crosshair size={22} color="var(--high)" />
        <div className="grow">
          <h3>See the email an attacker would send you</h3>
          <div className="meta">Built only from your public information</div>
        </div>
        <ChevronRight size={18} />
      </Link>

      <h2>Where your risk comes from</h2>
      <div className="card">
        {categories.map((c) => {
          const total = categoryTotal(c, findings)
          const open = categoryTotal(c, openFindings)
          return (
            <div key={c} style={{ marginBottom: 12 }}>
              <div className="row spread small" style={{ marginBottom: 6 }}>
                <span>{c}</span>
                <span className="muted">{open} / {total} pts</span>
              </div>
              <div className="bar">
                <span style={{ width: `${(open / maxCategory) * 100}%`, background: open ? 'var(--high)' : 'var(--accent)' }} />
              </div>
            </div>
          )
        })}
      </div>

      <h2>Exposure forecast</h2>
      <div className="card">
        <TrendChart history={history} forecastValues={forecast(score)} />
        <p className="small muted" style={{ margin: '8px 0 0' }}>
          <span style={{ color: 'var(--high)', fontWeight: 600 }}>Dashed line:</span> if nothing changes, new breaches
          and posts are predicted to push your score to <strong style={{ color: 'var(--text)' }}>{forecast(score)[2]}</strong> by
          January.
        </p>
      </div>

      <BottomSheet open={infoOpen} onClose={() => setInfoOpen(false)}>
        <h2 style={{ marginTop: 0 }}>What is the Phishability Score?</h2>
        <p className="muted small">
          A number from 0 to 100 that estimates how easy it would be to trick you with a phishing message made just for
          you. It is based on how much useful information about you is public, and how an attacker could combine it.
        </p>
        <p className="muted small">
          The predicted click chance comes from a model trained on simulated phishing campaigns: people with a similar
          exposure profile clicked at about this rate.
        </p>
        <Link to="/model" className="btn btn-secondary" onClick={() => setInfoOpen(false)}>
          How the prediction works
        </Link>
      </BottomSheet>

      <BottomSheet open={alertOpen} onClose={() => setAlertOpen(false)}>
        <h2 style={{ marginTop: 0 }}>Notifications</h2>
        {alerts.map((a) => (
          <Link key={a.id} to="/exposures/breach-email" className="list-item" onClick={() => setAlertOpen(false)}>
            <Bell size={18} color="var(--high)" />
            <div className="grow">
              <h3>{a.title}</h3>
              <div className="meta">{a.body} · {a.time}</div>
            </div>
            <ChevronRight size={16} />
          </Link>
        ))}
        <div className="list-item">
          <TrendingUp size={18} color="var(--muted)" />
          <div className="grow">
            <h3>Monthly report ready</h3>
            <div className="meta">Your score went up 5 points in September · 3 weeks ago</div>
          </div>
        </div>
      </BottomSheet>
    </>
  )
}
