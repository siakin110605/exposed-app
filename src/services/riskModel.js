// Exposure score and forecast.
// The score counts how much useful information about a person is public (points per finding).
// The click chance and the fix ranking come from the trained models in model.js.

export function phishabilityScore(findings, fixedIds) {
  const total = findings
    .filter((f) => !fixedIds.includes(f.id))
    .reduce((sum, f) => sum + f.weight, 0)
  return Math.min(100, total)
}

export function riskLevel(score) {
  if (score >= 60) return { label: 'High risk', color: 'var(--high)', key: 'high' }
  if (score >= 30) return { label: 'Medium risk', color: 'var(--medium)', key: 'medium' }
  return { label: 'Low risk', color: 'var(--accent)', key: 'low' }
}

// Forecast for the next months if nothing is fixed.
// Growth slows down over time, because most of the useful details are already public
// and each new one adds less. The range shows how uncertain the estimate is; it leans upwards
// because a single new breach can add many points at once.
export function forecast(currentScore, months = 3) {
  const expectedSteps = [2, 1.5, 1]
  let expected = currentScore
  return Array.from({ length: months }, (_, i) => {
    expected += expectedSteps[i] ?? 1
    const spread = 2 * (i + 1)
    return {
      value: Math.min(100, Math.round(expected)),
      low: Math.max(currentScore, Math.round(expected - spread / 2)),
      high: Math.min(100, Math.round(expected + spread)),
    }
  })
}
