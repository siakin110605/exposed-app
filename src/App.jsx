import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppStateProvider, useAppState } from './state/AppState.jsx'
import Layout, { StatusBar, Toast } from './components/Layout.jsx'
import Welcome from './screens/Welcome.jsx'
import Setup from './screens/Setup.jsx'
import SelfCheck from './screens/SelfCheck.jsx'
import Scan from './screens/Scan.jsx'
import Home from './screens/Home.jsx'
import Exposures from './screens/Exposures.jsx'
import ExposureDetail from './screens/ExposureDetail.jsx'
import Attack from './screens/Attack.jsx'
import FixPlan from './screens/FixPlan.jsx'
import Profile from './screens/Profile.jsx'
import ModelInfo from './screens/ModelInfo.jsx'
import Quiz from './screens/Quiz.jsx'

// Screens before the first scan have no tab bar
function FlowLayout() {
  return (
    <>
      <StatusBar />
      <main className="content">
        <Outlet />
      </main>
      <Toast />
    </>
  )
}

function StartRedirect() {
  const { onboarded, scanned } = useAppState()
  if (!onboarded) return <Navigate to="/welcome" replace />
  if (!scanned) return <Navigate to="/setup" replace />
  return <Navigate to="/home" replace />
}

export default function App() {
  return (
    <AppStateProvider>
      <div className="device">
        <div className="screen">
          <Routes>
            <Route element={<FlowLayout />}>
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/self-check" element={<SelfCheck />} />
              <Route path="/scan" element={<Scan />} />
            </Route>
            <Route element={<Layout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/exposures" element={<Exposures />} />
              <Route path="/exposures/:id" element={<ExposureDetail />} />
              <Route path="/attack" element={<Attack />} />
              <Route path="/fixes" element={<FixPlan />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/model" element={<ModelInfo />} />
              <Route path="/quiz" element={<Quiz />} />
            </Route>
            <Route path="*" element={<StartRedirect />} />
          </Routes>
        </div>
      </div>
    </AppStateProvider>
  )
}
