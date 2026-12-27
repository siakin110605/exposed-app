import { NavLink, Outlet } from 'react-router-dom'
import { BatteryFull, Crosshair, Home, ListChecks, Radar, Signal, User, Wifi } from 'lucide-react'
import { useAppState } from '../state/AppState.jsx'

export function StatusBar() {
  return (
    <div className="status-bar">
      <span>9:41</span>
      <span className="icons">
        <Signal size={14} />
        <Wifi size={14} />
        <BatteryFull size={16} />
      </span>
    </div>
  )
}

export function Toast() {
  const { toast } = useAppState()
  if (!toast) return null
  return <div className="toast" role="status">{toast}</div>
}

const tabs = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/exposures', label: 'Exposures', icon: Radar },
  { to: '/attack', label: 'Attack', icon: Crosshair },
  { to: '/fixes', label: 'Fix plan', icon: ListChecks },
  { to: '/profile', label: 'Profile', icon: User },
]

export default function Layout() {
  const { findings, fixedIds } = useAppState()

  return (
    <>
      <StatusBar />
      <main className="content">
        <Outlet />
      </main>
      <nav className="tab-bar">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
            <Icon size={22} />
            {label}
            {to === '/exposures' && findings.length > 0 && fixedIds.length === 0 && <span className="dot" />}
          </NavLink>
        ))}
      </nav>
      <Toast />
    </>
  )
}
