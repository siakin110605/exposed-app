// Placeholder risk model used by the mockup.
// The real version will be a trained classifier; this keeps the same inputs and outputs
// so the screens do not need to change when it is replaced.

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 }

export function phishabilityScore(findings, fixedIds) {
  const total = findings
    .filter((f) => !fixedIds.includes(f.id))
    .reduce((sum, f) => sum + f.weight, 0)
  return Math.min(100, total)
}

// Probability that a targeted phishing email would get a click, from the score.
export function clickProbability(score) {
  const p = 1 / (1 + Math.exp(-(score - 55) / 14))
  return Math.round(p * 100)
}

export function riskLevel(score) {
  if (score >= 60) return { label: 'High risk', color: 'var(--high)', key: 'high' }
  if (score >= 30) return { label: 'Medium risk', color: 'var(--medium)', key: 'medium' }
  return { label: 'Low risk', color: 'var(--accent)', key: 'low' }
}

// Forecast for the next months if nothing is fixed: new breaches and posts keep adding exposure.
export function forecast(currentScore, months = 3) {
  const monthlyDrift = 3.5
  return Array.from({ length: months }, (_, i) =>
    Math.min(100, Math.round(currentScore + monthlyDrift * (i + 1)))
  )
}

// Recommender: rank open fixes by impact per minute of effort.
// Findings used by the attack email get a boost because they unlock a real attack path.
export function rankFixes(findings, fixedIds, attackFindingIds, dismissedIds = []) {
  return findings
    .filter((f) => !fixedIds.includes(f.id) && !dismissedIds.includes(f.id))
    .map((f) => {
      const inAttack = attackFindingIds.includes(f.id)
      const impact = f.weight * (inAttack ? 1.3 : 1)
      return { ...f, inAttack, priority: impact / Math.sqrt(f.effort) }
    })
    .sort((a, b) => b.priority - a.priority || SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}

export function explainRecommendation(fix, rank) {
  const reasons = []
  if (rank === 0) reasons.push('Biggest drop in risk for the time it takes')
  if (fix.inAttack) reasons.push('used directly in your simulated attack')
  if (fix.effort <= 5) reasons.push(`only about ${fix.effort} min`)
  if (fix.severity === 'high') reasons.push('high severity')
  if (reasons.length === 0) reasons.push(`removes ${fix.weight} points from your score`)
  const text = reasons.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1) + '.'
}
