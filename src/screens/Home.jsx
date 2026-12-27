import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronRight, Crosshair, GraduationCap, Info, TrendingUp, UserCheck } from 'lucide-react'
import { alerts, peerAverage, scoreHistory } from '../data/mockData.js'
import { syntheticAverage } from '../services/peers.js'
import { forecast, phishabilityScore } from '../services/riskModel.js'
import { metrics, rankFixes } from '../services/model.js'
import { useAppState } from '../state/AppState.jsx'
import { BottomSheet, PageHeader, ScoreGauge, TrendChart } from '../components/ui.jsx'
import TreePath from '../components/TreePath.jsx'

const categories = ['Credentials', 'Work', 'Contact', 'Location', 'Personal']
const metricsUsers = metrics.data.users.toLocaleString('en-US')

export default function Home() {
  const {
    profile, isSelf, selfName, findings, attackFindingIds,
    score, probability, prediction, fixedIds, quizScore, clickChanceWith,
  } = useAppState()
  const [infoOpen, setInfoOpen] = useState(false)
  const [clickInfoOpen, setClickInfoOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)

  const openFindings = findings.filter((f) => !fixedIds.includes(f.id))
  const topThree = rankFixes(findings, fixedIds, attackFindingIds, [], quizScore).slice(0, 3)
  const projectedChance = clickChanceWith([...fixedIds, ...topThree.map((f) => f.id)])
  const projectedScore = phishabilityScore(findings, [...fixedIds, ...topThree.map((f) => f.id)])
  const history = [...scoreHistory.slice(0, -1), { label: 'Oct', score }]
  const categoryTotal = (c, list) => list.filter((f) => f.category === c).reduce((s, f) => s + f.weight, 0)
  const projection = forecast(score)
  const january = projection[projection.length - 1]

  return (
    <>
      <PageHeader
        title={isSelf ? (selfName ? `Hi, ${selfName}` : 'Your result') : `Hi, ${profile.name.split(' ')[0]}`}
        subtitle={isSelf ? 'From your own answers' : 'Demo profile · last scan today, 09:30'}
        action={isSelf ? (
          <Link to="/self-check" className="icon-btn" aria-label="Change my answers">
            <UserCheck size={18} color="var(--text)" />
          </Link>
        ) : (
          <button className="icon-btn" onClick={() => setAlertOpen(true)} aria-label="Notifications">
            <Bell size={18} />
          </button>
        )}
      />

      {!isSelf && fixedIds.length === 0 && (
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
          {isSelf ? 'Average of the synthetic people' : 'Average for people your age'}:{' '}
          <strong style={{ color: 'var(--text)' }}>{isSelf ? syntheticAverage : peerAverage}</strong>
        </p>
      </div>

      <div className="stat-grid" style={{ marginTop: 12 }}>
        <button className="stat stat-btn" onClick={() => setClickInfoOpen(true)} aria-label="What is the predicted click chance">
          <div className="row spread">
            <div className="label">Predicted click chance</div>
            <Info size={14} color="var(--muted)" />
          </div>
          <div className="num" style={{ color: probability > 50 ? 'var(--high)' : 'var(--accent)' }}>{probability}%</div>
          <div className="hint">from {prediction.n} similar people</div>
        </button>
        <div className="stat">
          <div className="label">Open exposures</div>
          <div className="num">{openFindings.length}</div>
          <div className="hint">{findings.length - openFindings.length} fixed so far</div>
        </div>
      </div>

      {isSelf && (
        <p className="small muted" style={{ margin: '10px 2px 0' }}>
          This is an estimate from {metricsUsers} synthetic people, not a measurement of you.
        </p>
      )}

      {topThree.length > 0 && (
        <Link to="/fixes" className="list-item" style={{ marginTop: 12, borderColor: 'var(--accent)' }}>
          <TrendingUp size={22} color="var(--accent)" />
          <div className="grow">
            <h3>{topThree.length === 1 ? 'Fix this one' : `Fix the top ${topThree.length}`} to drop to {projectedScore}</h3>
            <div className="meta">
              Predicted click chance {probability}% → {projectedChance}%, about{' '}
              {topThree.reduce((s, f) => s + f.effort, 0)} min
            </div>
          </div>
          <ChevronRight size={18} />
        </Link>
      )}

      {!isSelf && (
        <Link to="/self-check" className="list-item">
          <UserCheck size={22} color="var(--accent)" />
          <div className="grow">
            <h3>Now check yourself</h3>
            <div className="meta">8 questions, your own prediction and fix plan</div>
          </div>
          <ChevronRight size={18} />
        </Link>
      )}

      {quizScore == null ? (
        <Link to="/quiz" className="list-item">
          <GraduationCap size={22} color="var(--medium)" />
          <div className="grow">
            <h3>Real or phishing? Take the 1 minute quiz</h3>
            <div className="meta">Your result is used by the prediction. Until then it assumes an average result.</div>
          </div>
          <ChevronRight size={18} />
        </Link>
      ) : (
        <Link to="/quiz" className="list-item">
          <GraduationCap size={22} color="var(--accent)" />
          <div className="grow">
            <h3>Quiz result: {quizScore} of 4</h3>
            <div className="meta">Included in your prediction. Tap to try again.</div>
          </div>
          <ChevronRight size={18} />
        </Link>
      )}

      <Link to="/attack" className="list-item">
        <Crosshair size={22} color="var(--high)" />
        <div className="grow">
          <h3>See the email an attacker would send you</h3>
          <div className="meta">{isSelf ? 'Based on what you told us is public' : 'Built only from your public information'}</div>
        </div>
        <ChevronRight size={18} />
      </Link>

      {findings.length > 0 && <>
      <h2>Where your risk comes from</h2>
      <div className="card">
        <p className="small muted" style={{ margin: '0 0 12px' }}>
          How your score of <strong style={{ color: 'var(--text)' }}>{score}</strong> points is split by type of exposure.
        </p>
        {categories.filter((c) => categoryTotal(c, findings) > 0).map((c) => {
          const total = categoryTotal(c, findings)
          const open = categoryTotal(c, openFindings)
          const share = score > 0 ? (open / score) * 100 : 0
          return (
            <div key={c} style={{ marginBottom: 12 }}>
              <div className="row spread small" style={{ marginBottom: 6 }}>
                <span>{c}</span>
                <span className="muted">
                  {open === 0 ? `fixed (${total} pts removed)` : `${open} of ${score} pts · ${Math.round(share)}%`}
                </span>
              </div>
              <div className="bar">
                <span style={{ width: `${share}%`, background: 'var(--high)' }} />
              </div>
            </div>
          )
        })}
      </div>

      </>}

      {/* the forecast needs past scans, which only the demo profile has */}
      {!isSelf && <>
      <h2>Exposure forecast</h2>
      <div className="card">
        <TrendChart history={history} forecast={projection} />
        <p className="small muted" style={{ margin: '8px 0 0' }}>
          <span style={{ color: 'var(--high)', fontWeight: 600 }}>Dashed line:</span> if you keep posting like you do now
          and fix nothing, your score is expected to reach <strong style={{ color: 'var(--text)' }}>{january.value}</strong>{' '}
          by January (likely range {january.low} to {january.high}).
        </p>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          The increase slows down because most of your useful details are already public. A new data breach would add
          more points at once.
        </p>
      </div>
      </>}

      <BottomSheet open={infoOpen} onClose={() => setInfoOpen(false)}>
        <h2 style={{ marginTop: 0 }}>What is the Phishability Score?</h2>
        <p className="muted small">
          A number from 0 to 100 that estimates how easy it would be to trick you with a phishing message made just for
          you. It is based on how much useful information about you is public, and how an attacker could combine it.
        </p>
        <p className="muted small">
          The predicted click chance comes from a decision tree trained on {metricsUsers} simulated people: those with
          an exposure profile like yours clicked a targeted email at about this rate.
        </p>
        <Link to="/model" className="btn btn-secondary" onClick={() => setInfoOpen(false)}>
          How the prediction works
        </Link>
      </BottomSheet>

      <BottomSheet open={clickInfoOpen} onClose={() => setClickInfoOpen(false)}>
        <h2 style={{ marginTop: 0 }}>Score and click chance: what is the difference?</h2>
        <p className="muted small">
          They answer two different questions and are calculated in different ways.
        </p>
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Phishability Score: {score} / 100</h3>
          <p className="muted small" style={{ margin: '6px 0 0' }}>
            <strong style={{ color: 'var(--text)' }}>How much can an attacker learn about you?</strong> Every public detail
            adds points.
          </p>
        </div>
        <div className="card" style={{ marginTop: 10 }}>
          <h3>Predicted click chance: {probability}%</h3>
          <p className="muted small" style={{ margin: '6px 0 0' }}>
            <strong style={{ color: 'var(--text)' }}>What does that mean in practice?</strong> Out of 100 people with a
            profile like yours who receive an email written for them, about {probability} click the link.
          </p>
        </div>
        <p className="muted small">
          The score adds up points for every public detail. The click chance comes from a decision tree that looks at
          which details are public together, and at your quiz result. Some details matter much more in combination: a
          named manager is a strong pretext only when your employer is public too. This is how the tree reached your{' '}
          {probability}%:
        </p>
        <TreePath prediction={prediction} quizTaken={quizScore != null} />
        <p className="muted small">
          That is why some fixes lower your click chance a lot and others only lower your score.
        </p>
        <Link to="/model" className="btn btn-secondary" onClick={() => setClickInfoOpen(false)}>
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
