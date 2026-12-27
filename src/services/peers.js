// Average Phishability Score of the synthetic people, with the same points per exposure as the app.

import { findings } from '../data/mockData.js'
import { breachPoints } from '../data/selfCheck.js'
import { FINDING_FEATURE, syntheticProfiles } from './model.js'

function scoreOf(person) {
  const total = findings.reduce((sum, f) => {
    const value = person[FINDING_FEATURE[f.id]]
    return sum + (f.id === 'breach-email' ? breachPoints(value) : value * f.weight)
  }, 0)
  return Math.min(100, total)
}

const people = syntheticProfiles()
export const syntheticAverage = Math.round(people.reduce((sum, p) => sum + scoreOf(p), 0) / people.length)
