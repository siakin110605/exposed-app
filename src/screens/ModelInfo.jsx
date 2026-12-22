import { BarChart3, Database, ListOrdered, ShieldCheck } from 'lucide-react'
import { findings } from '../data/mockData.js'
import { FEATURE_LABEL, metrics } from '../services/model.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader } from '../components/ui.jsx'
import TreePath from '../components/TreePath.jsx'

const pct = (v) => `${Math.round(v * 100)}%`
const bandLabel = { '(-0.001, 0.15]': '0 to 15%', '(0.15, 0.3]': '15 to 30%', '(0.3, 0.5]': '30 to 50%', '(0.5, 1.0]': 'over 50%' }

const dataSources = [
  { source: 'Data breaches', how: 'Official breach notification APIs, checked by email' },
  { source: 'LinkedIn, Instagram', how: 'Only what is public, read through the accounts you choose to connect, with your permission' },
  { source: 'GitHub', how: 'Public GitHub API (profile and public commits)' },
  { source: 'Forums and web', how: 'Public search results for your name, email and phone' },
]

const steps = [
  {
    icon: Database,
    title: '1. Collect public signals',
    text: 'The scan gathers only public information: breach records, profile fields, public posts and public commits. It never logs in as you and never collects short lived content such as stories.',
  },
  {
    icon: BarChart3,
    title: '2. Predict your risk',
    text: `Each exposure becomes a feature (for example "employer is public", "phone is public"), plus your quiz result. A decision tree trained on ${metrics.data.users.toLocaleString('en-US')} synthetic users predicts how likely someone with your profile is to click a targeted email.`,
  },
  {
    icon: ListOrdered,
    title: '3. Recommend fixes',
    text: `A k-nearest-neighbors recommender finds the ${metrics.knn.k} synthetic users whose exposure profile is closest to yours and predicts how useful each fix would be for you from their ratings. The tree adds how much each fix lowers your click chance. A 👎 removes a suggestion from your plan.`,
  },
  {
    icon: ShieldCheck,
    title: '4. Forecast and monitor',
    text: 'Your score history is used to forecast where your exposure is heading, with a range that shows how certain the estimate is. Monitoring alerts you when a new breach or public detail appears.',
  },
]

export default function ModelInfo() {
  const { prediction, quizScore } = useAppState()
  const t = metrics.tree
  const k = metrics.knn
  const knnGain = Math.round((1 - k.testMae / k.baselineMae) * 100)
  const total = findings.reduce((sum, f) => sum + f.weight, 0)
  const breachPoints = findings.filter((f) => f.source === 'breaches').reduce((sum, f) => sum + f.weight, 0)

  return (
    <>
      <PageHeader title="How it works" back />

      {steps.map(({ icon: Icon, title, text }) => (
        <div key={title} className="card" style={{ marginTop: 12 }}>
          <div className="row">
            <span className="source-icon sev-fixed">
              <Icon size={20} />
            </span>
            <h3>{title}</h3>
          </div>
          <p className="small muted" style={{ margin: '10px 0 0' }}>{text}</p>
        </div>
      ))}

      <h2>Where the data comes from</h2>
      <div className="card">
        {dataSources.map((d) => (
          <div key={d.source} style={{ marginBottom: 10 }}>
            <div className="small" style={{ fontWeight: 600 }}>{d.source}</div>
            <div className="small muted">{d.how}</div>
          </div>
        ))}
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          No scraping, no fake accounts and no private messages. If a platform does not allow access, that source is
          skipped.
        </p>
      </div>

      <h2>More than a breach check</h2>
      <div className="card">
        <p className="small muted" style={{ margin: 0 }}>
          Breach lookup services answer one question: is your email in a leak? In the demo scan that is only{' '}
          <strong style={{ color: 'var(--text)' }}>{breachPoints} of {total} points</strong>.
        </p>
        <div className="bar" style={{ margin: '10px 0' }}>
          <span style={{ width: `${(breachPoints / total) * 100}%`, background: 'var(--medium)' }} />
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          The other {total - breachPoints} points come from details a breach check never sees, such as your employer, your
          manager's name, your phone number and your routine. Exposed also shows how an attacker would combine them, and
          ranks what to fix first.
        </p>
      </div>

      <h2>Your prediction, step by step</h2>
      <div className="card">
        <p className="small muted" style={{ margin: 0 }}>
          The tree asks one question at a time about your profile until it reaches a group of similar people.
        </p>
        <TreePath prediction={prediction} quizTaken={quizScore != null} />
      </div>

      <h2>How well the models work</h2>
      <div className="card">
        <h3>Click prediction: decision tree</h3>
        <p className="small muted" style={{ margin: '6px 0 10px' }}>
          Trained on {metrics.data.train.toLocaleString('en-US')} synthetic users and tested on{' '}
          {metrics.data.test.toLocaleString('en-US')} it had never seen. Depth {t.maxDepth}, {t.leaves} leaves, chosen
          with 5-fold cross validation.
        </p>
        <div className="stat-grid">
          <div className="stat">
            <div className="label">ROC AUC</div>
            <div className="num" style={{ fontSize: 22 }}>{t.testAuc.toFixed(2)}</div>
            <div className="hint">0.5 = guessing, 1 = perfect</div>
          </div>
          <div className="stat">
            <div className="label">Accuracy</div>
            <div className="num" style={{ fontSize: 22 }}>{pct(t.testAccuracy)}</div>
            <div className="hint">{pct(t.baselineAccuracy)} if it always said "no click"</div>
          </div>
        </div>
        <p className="small muted" style={{ margin: '12px 0 6px' }}>
          Only {pct(metrics.data.clickRate)} of people click, so accuracy says little. What matters is that the predicted
          chances match what happened:
        </p>
        <table className="metric-table small">
          <thead>
            <tr><th>Predicted</th><th>People</th><th>Predicted avg</th><th>Clicked</th></tr>
          </thead>
          <tbody>
            {t.calibration.map((c) => (
              <tr key={c.band}>
                <td>{bandLabel[c.band] ?? c.band}</td>
                <td>{c.people}</td>
                <td>{pct(c.predicted)}</td>
                <td>{pct(c.actual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted" style={{ margin: '12px 0 6px' }}>What the tree relies on most:</p>
        {t.importance.slice(0, 5).map((f) => (
          <div key={f.feature} style={{ marginBottom: 8 }}>
            <div className="row spread small"><span>{FEATURE_LABEL[f.feature]}</span><span className="muted">{pct(f.importance)}</span></div>
            <div className="bar"><span style={{ width: pct(f.importance / t.importance[0].importance), background: 'var(--accent)' }} /></div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h3>Fix plan: k-nearest neighbors</h3>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          K = {k.k}, chosen on a validation set. On test users it predicts the star rating of a fix with an average error
          of <strong style={{ color: 'var(--text)' }}>{k.testMae.toFixed(2)} stars</strong>, against{' '}
          {k.baselineMae.toFixed(2)} when every fix just gets its average rating: {knnGain}% better, because it listens to
          people like you.
        </p>
      </div>

      <h2>Model inputs</h2>
      <div className="card">
        <div className="chips" style={{ flexWrap: 'wrap' }}>
          {Object.values(FEATURE_LABEL).map((f) => (
            <span key={f} className="chip">{f}</span>
          ))}
        </div>
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        The models are trained on synthetic data, because real click data from phishing campaigns is not public. The
        synthetic people (their jobs, habits and what they share online) were written by a language model; whether they
        clicked comes from documented assumptions about phishing risk. Predictions describe risk, not certainty.
      </p>
    </>
  )
}
