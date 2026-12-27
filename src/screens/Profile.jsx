import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Brain, ChevronRight, GraduationCap, Pencil, RefreshCw, Trash2, UserCheck } from 'lucide-react'
import { useAppState } from '../state/AppState.jsx'
import { BottomSheet, PageHeader, Toggle } from '../components/ui.jsx'

const rescanOptions = ['Daily', 'Weekly', 'Monthly']

export default function Profile() {
  const { profile, isSelf, selfName, settings, updateSettings, resetDemo, showToast } = useAppState()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const navigate = useNavigate()

  const name = isSelf ? selfName || 'You' : profile.name
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)

  function deleteData() {
    resetDemo()
    navigate('/welcome', { replace: true })
  }

  return (
    <>
      <PageHeader title="Profile" />

      <div className="card row" style={{ marginTop: 14 }}>
        <div className="avatar">{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3>{name}</h3>
          <div className="small muted">{isSelf ? 'Result from your own answers' : `${profile.email} (demo)`}</div>
        </div>
        <Link to={isSelf ? '/self-check' : '/setup'} className="icon-btn" aria-label={isSelf ? 'Change my answers' : 'Edit details'}>
          <Pencil size={16} />
        </Link>
      </div>

      {/* accounts and monitoring belong to the simulated scan */}
      {!isSelf && <>
      <h2>Monitored accounts</h2>
      <div className="card" style={{ padding: '4px 16px' }}>
        {[
          ['Instagram', profile.instagram],
          ['LinkedIn', profile.linkedin],
          ['GitHub', profile.github],
        ].map(([label, value]) => (
          <div key={label} className="setting-row small">
            <span className="grow">{label}</span>
            <span className="muted">{value || 'Not added'}</span>
          </div>
        ))}
      </div>

      <h2>Monitoring</h2>
      <div className="card" style={{ padding: '4px 16px' }}>
        <div className="setting-row">
          <div className="grow">
            <h3>Continuous monitoring</h3>
            <div className="small muted">Check for new exposures in the background</div>
          </div>
          <Toggle label="Continuous monitoring" on={settings.monitoring} onChange={(v) => updateSettings({ monitoring: v })} />
        </div>
        <div className="setting-row">
          <div className="grow">
            <h3>Instant alerts</h3>
            <div className="small muted">Notify me when a new breach includes my email</div>
          </div>
          <Toggle label="Instant alerts" on={settings.alerts} onChange={(v) => updateSettings({ alerts: v })} />
        </div>
        <div className="setting-row">
          <div className="grow">
            <h3>Monthly report</h3>
            <div className="small muted">Score trend and forecast by email</div>
          </div>
          <Toggle label="Monthly report" on={settings.weeklyReport} onChange={(v) => updateSettings({ weeklyReport: v })} />
        </div>
        <div className="setting-row" style={{ flexWrap: 'wrap' }}>
          <h3 className="grow">Full re-scan</h3>
          <div className="chips">
            {rescanOptions.map((o) => (
              <button
                key={o}
                className={'chip' + (settings.rescan === o ? ' active' : '')}
                onClick={() => updateSettings({ rescan: o })}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      </div>

      </>}

      <h2>More</h2>
      <Link to="/self-check" className="list-item">
        <UserCheck size={20} color="var(--accent)" />
        <span className="grow">{isSelf ? 'Change my answers' : 'Check yourself'}</span>
        <ChevronRight size={16} />
      </Link>
      <Link to="/model" className="list-item">
        <Brain size={20} color="var(--accent)" />
        <span className="grow">How the prediction works</span>
        <ChevronRight size={16} />
      </Link>
      <Link to="/quiz" className="list-item">
        <GraduationCap size={20} color="var(--accent)" />
        <span className="grow">Real or phishing? quiz</span>
        <ChevronRight size={16} />
      </Link>
      <button className="list-item" onClick={() => navigate(isSelf ? '/setup' : '/scan')}>
        <RefreshCw size={20} color="var(--accent)" />
        <span className="grow">{isSelf ? 'Switch to the demo profile' : 'Run a new scan now'}</span>
        <ChevronRight size={16} />
      </button>
      <button className="list-item" onClick={() => setConfirmDelete(true)}>
        <Trash2 size={20} color="var(--high)" />
        <span className="grow" style={{ color: 'var(--high)' }}>Delete my data</span>
      </button>

      <p className="small muted" style={{ textAlign: 'center', marginTop: 18 }}>Exposed v1.0 · course project</p>

      <BottomSheet open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <h2 style={{ marginTop: 0 }}>Delete all your data?</h2>
        <p className="small muted">
          This removes your details, scan results and fix progress. You can start again with a new scan at any time.
        </p>
        <button className="btn btn-danger" onClick={deleteData}>Delete everything</button>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setConfirmDelete(false)
            showToast('Nothing was deleted')
          }}
        >
          Cancel
        </button>
      </BottomSheet>
    </>
  )
}
