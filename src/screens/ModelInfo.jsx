import { BarChart3, Database, ListOrdered, ShieldCheck } from 'lucide-react'
import { PageHeader } from '../components/ui.jsx'

const steps = [
  {
    icon: Database,
    title: '1. Collect public signals',
    text: 'The scan gathers only public information: breach records, profile fields, post metadata and public commits.',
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
    text: 'Your score history is used to forecast where your exposure is heading, so you can act before the next breach, not after it.',
  },
]

export default function ModelInfo() {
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
