import { useNavigate } from 'react-router-dom'
import { Briefcase, Camera, ChevronLeft, Code, Database, Globe } from 'lucide-react'
import { riskLevel } from '../services/riskModel.js'

const sourceIcons = { breaches: Database, linkedin: Briefcase, instagram: Camera, github: Code, web: Globe }

export function SourceIcon({ source, severity, size = 20 }) {
  const Icon = sourceIcons[source] || Globe
  return (
    <span className={`source-icon sev-${severity}`}>
      <Icon size={size} />
    </span>
  )
}

export function SeverityPill({ severity }) {
  return <span className={`pill sev-${severity}`}>{severity === 'fixed' ? 'Fixed' : severity}</span>
}

export function PageHeader({ title, subtitle, back, action }) {
  const navigate = useNavigate()
  return (
    <div className="page-header">
      {back && (
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Go back">
          <ChevronLeft size={20} />
        </button>
      )}
      <div style={{ flex: 1 }}>
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Toggle({ on, onChange, label }) {
  return (
    <button
      className={'toggle' + (on ? ' on' : '')}
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
    />
  )
}

export function BottomSheet({ open, onClose, children }) {
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        {children}
      </div>
    </div>
  )
}

// Semicircle gauge for the Phishability Score
export function ScoreGauge({ score }) {
  const level = riskLevel(score)
  const radius = 90
  const circumference = Math.PI * radius
  const offset = circumference * (1 - score / 100)

  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 220 125" width="220" height="125">
        <path
          d="M 20 110 A 90 90 0 0 1 200 110"
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 20 110 A 90 90 0 0 1 200 110"
          fill="none"
          stroke={level.color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s' }}
        />
      </svg>
      <div className="value">
        <strong>{score}</strong>
        <span className="small" style={{ color: level.color, fontWeight: 700 }}>
          {level.label}
        </span>
      </div>
    </div>
  )
}

export function TrendChart({ history, forecast }) {
  const width = 310
  const height = 110
  const pad = 14
  const points = [...history.map((h) => h.score), ...forecast.map((f) => f.value)]
  const labels = [...history.map((h) => h.label), 'Nov', 'Dec', 'Jan']
  const min = 30
  const max = 100
  const x = (i) => pad + (i * (width - pad * 2)) / (points.length - 1)
  const y = (v) => height - 22 - ((v - min) / (max - min)) * (height - 40)

  const past = history.map((h, i) => `${x(i)},${y(h.score)}`).join(' ')
  const lastIndex = history.length - 1
  const last = history[lastIndex].score
  const future = [last, ...forecast.map((f) => f.value)].map((v, i) => `${x(lastIndex + i)},${y(v)}`).join(' ')
  const upper = [last, ...forecast.map((f) => f.high)].map((v, i) => `${x(lastIndex + i)},${y(v)}`)
  const lower = [last, ...forecast.map((f) => f.low)].map((v, i) => `${x(lastIndex + i)},${y(v)}`).reverse()

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Score trend and forecast with range">
      <polygon points={[...upper, ...lower].join(' ')} fill="var(--high)" opacity="0.15" />
      <polyline points={past} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      <polyline points={future} fill="none" stroke="var(--high)" strokeWidth="2.5" strokeDasharray="5 5" />
      {points.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="3.5" fill={i > lastIndex ? 'var(--high)' : 'var(--accent)'} />
      ))}
      {labels.map((l, i) => (
        <text key={l} x={x(i)} y={height - 4} textAnchor="middle" fontSize="10" fill="var(--muted)">
          {l}
        </text>
      ))}
    </svg>
  )
}
