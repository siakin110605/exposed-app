import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { attackEmail as demoAttack, demoProfile, findings as demoFindings } from '../data/mockData.js'
import { buildAttack, buildFindings } from '../data/selfCheck.js'
import { phishabilityScore } from '../services/riskModel.js'
import { clickPercent, featuresFor, predictClick } from '../services/model.js'

const STORAGE_KEY = 'exposed-demo-state-v3'
const OLD_STORAGE_KEYS = ['exposed-demo-state', 'exposed-demo-state-v2']

const initialState = {
  onboarded: false,
  scanned: false,
  profile: demoProfile,
  answers: null, // answers of "Check yourself", null while the demo profile is shown
  selfName: '',
  fixedIds: [],
  dismissedIds: [],
  feedback: {},
  quizScore: null,
  settings: {
    monitoring: true,
    alerts: true,
    weeklyReport: false,
    rescan: 'Weekly',
  },
}

function loadState() {
  try {
    OLD_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...initialState, ...JSON.parse(saved) } : initialState
  } catch {
    return initialState
  }
}

const AppStateContext = createContext(null)

const findingsIn = (email) => [
  ...new Set(email.paragraphs.flat().filter((p) => p.finding).map((p) => p.finding)),
]

// progress belongs to one profile, so it starts again when the profile changes
const freshProgress = { fixedIds: [], dismissedIds: [], feedback: {} }

export function AppStateProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage can be blocked in private mode, the demo still works without it
    }
  }, [state])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const value = useMemo(() => {
    const isSelf = state.answers != null
    const findings = isSelf ? buildFindings(state.answers) : demoFindings
    const attackEmail = isSelf ? buildAttack(state.answers, state.selfName) : demoAttack
    const score = phishabilityScore(findings, state.fixedIds)
    const features = featuresFor(findings, state.fixedIds, state.quizScore)
    const update = (patch) => setState((s) => ({ ...s, ...patch }))

    return {
      ...state,
      isSelf,
      findings,
      attackEmail,
      attackFindingIds: findingsIn(attackEmail),
      score,
      features,
      prediction: predictClick(features),
      probability: clickPercent(features),
      clickChanceWith: (fixedIds) => clickPercent(featuresFor(findings, fixedIds, state.quizScore)),
      setQuizScore: (quizScore) => update({ quizScore }),
      toast,
      showToast: setToast,
      completeOnboarding: () => update({ onboarded: true }),
      startDemo: (profile) => update({ profile, ...(isSelf ? { answers: null, ...freshProgress } : {}) }),
      startSelfCheck: (answers, selfName) => update({ answers, selfName, scanned: true, ...freshProgress }),
      finishScan: () => update({ scanned: true }),
      toggleFixed: (id) =>
        setState((s) => ({
          ...s,
          fixedIds: s.fixedIds.includes(id) ? s.fixedIds.filter((x) => x !== id) : [...s.fixedIds, id],
        })),
      dismissFix: (id) => setState((s) => ({ ...s, dismissedIds: [...s.dismissedIds, id] })),
      restoreDismissed: () => update({ dismissedIds: [] }),
      setFeedback: (id, vote) =>
        setState((s) => ({ ...s, feedback: { ...s.feedback, [id]: s.feedback[id] === vote ? null : vote } })),
      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      resetDemo: () => setState(initialState),
    }
  }, [state, toast])

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  return useContext(AppStateContext)
}
