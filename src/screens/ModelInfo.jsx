import { BarChart3, Database, ListOrdered, ShieldCheck } from 'lucide-react'
import { findings } from '../data/mockData.js'
import { PageHeader } from '../components/ui.jsx'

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
    text: 'Each exposure becomes a feature (for example "employer is public", "phone is public"). A classifier trained on results from simulated phishing campaigns predicts how likely someone with your profile is to click a targeted email.',
  },
  {
    icon: ListOrdered,
    title: '3. Recommend fixes',
    text: 'The fix plan ranks actions by how many points they remove per minute of effort. Fixes that break your simulated attack get a boost, and your 👍 / 👎 feedback adjusts future suggestions.',
  },
  {
    icon: ShieldCheck,
    title: '4. Forecast and monitor',
    text: 'Your score history is used to forecast where your exposure is heading, with a range that shows how certain the estimate is. Monitoring alerts you when a new breach or public detail appears.',
  },
]

export default function ModelInfo() {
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

      <h2>Model inputs</h2>
      <div className="card">
        <div className="chips" style={{ flexWrap: 'wrap' }}>
          {['Breach count', 'Employer public', 'Work email guessable', 'Phone public', 'Routine visible', 'Colleagues named', 'Security answers', 'Account age'].map((f) => (
            <span key={f} className="chip">{f}</span>
          ))}
        </div>
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        Predictions are estimates with a margin of about ±6%. They describe risk, not certainty.
      </p>
    </>
  )
}
