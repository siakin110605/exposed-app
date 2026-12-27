import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { sources } from '../data/mockData.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader, SeverityPill, SourceIcon } from '../components/ui.jsx'

const filters = ['All', 'High', 'Medium', 'Low', 'Fixed']

export default function Exposures() {
  const { findings, isSelf, fixedIds } = useAppState()
  const [filter, setFilter] = useState('All')

  const visible = findings.filter((f) => {
    const fixed = fixedIds.includes(f.id)
    if (filter === 'All') return true
    if (filter === 'Fixed') return fixed
    return !fixed && f.severity === filter.toLowerCase()
  })

  return (
    <>
      <PageHeader title="Exposures" subtitle={`${findings.length - fixedIds.length} open ${isSelf ? 'from your answers' : `across ${sources.length} sources`}`} />

      <div className="chips" style={{ margin: '16px 0' }}>
        {filters.map((f) => (
          <button key={f} className={'chip' + (filter === f ? ' active' : '')} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 && (
        <div className="card" style={{ textAlign: 'center' }}>
          <p className="muted small" style={{ margin: 0 }}>
            {filter === 'Fixed' ? 'Nothing fixed yet. Your fix plan is a good place to start.' : 'No exposures here.'}
          </p>
        </div>
      )}

      {visible.map((f) => {
        const fixed = fixedIds.includes(f.id)
        const status = fixed ? 'fixed' : f.severity
        return (
          <Link key={f.id} to={`/exposures/${f.id}`} className="list-item">
            <SourceIcon source={f.source} severity={status} />
            <div className="grow">
              <h3 style={fixed ? { textDecoration: 'line-through', color: 'var(--muted)' } : undefined}>{f.title}</h3>
              <div className="meta">
                {isSelf ? f.category : sources.find((s) => s.id === f.source).label} · {fixed ? 'removed' : `+${f.weight} pts`}
              </div>
            </div>
            <SeverityPill severity={status} />
            <ChevronRight size={16} color="var(--muted)" />
          </Link>
        )
      })}
    </>
  )
}
