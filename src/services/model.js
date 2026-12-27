// Runs the two trained models inside the app.
// Both are trained in Python (ml/train.py) on synthetic users and exported as JSON,
// so the app needs no server: the tree and the neighbor profiles ship with the bundle.

import tree from '../model/tree.json'
import knn from '../model/knn.json'
import metrics from '../model/metrics.json'

export { metrics }

// Which model feature each finding switches on.
export const FINDING_FEATURE = {
  'breach-email': 'unresolved_breaches',
  'employer-public': 'employer_public',
  'email-format': 'work_email_exposed',
  'phone-forum': 'phone_public',
  'routine-location': 'routine_visible',
  'manager-name': 'manager_named',
  'security-answers': 'personal_answers_public',
  'github-email': 'email_in_commits',
}

export const FEATURE_LABEL = {
  unresolved_breaches: 'Breaches with a password still in use',
  employer_public: 'Employer public',
  work_email_exposed: 'Work email guessable',
  phone_public: 'Phone number public',
  routine_visible: 'Weekly routine visible',
  manager_named: 'Manager named in posts',
  personal_answers_public: 'Security answers public',
  email_in_commits: 'Email in public commits',
  awareness: 'Quiz result (awareness)',
}

// Used when the quiz has not been taken yet: the average result of the synthetic users.
export const DEFAULT_AWARENESS = 2

// Builds the model input for a person from the findings that are still open.
export function featuresFor(findings, fixedIds, awareness) {
  const x = Object.fromEntries(tree.features.map((f) => [f, 0]))
  findings
    .filter((f) => !fixedIds.includes(f.id))
    .forEach((f) => {
      const feature = FINDING_FEATURE[f.id]
      if (!feature) return
      x[feature] = feature === 'unresolved_breaches' ? f.breaches ?? 1 : 1
    })
  x.awareness = awareness ?? DEFAULT_AWARENESS
  return x
}

// The exposures of the synthetic people who ship with the app, used to compare a score with theirs.
export function syntheticProfiles() {
  return knn.users.map((u) => Object.fromEntries(knn.features.map((f, j) => [f, u.x[j]])))
}

// ---------- decision tree: predicted click chance ----------

// Sends a person down the tree. Returns the click chance (share of clickers in the leaf),
// the leaf counts and every question asked on the way.
export function predictClick(x) {
  const path = []
  let i = 0
  let node = tree.nodes[0]
  while (node.feature) {
    const value = x[node.feature]
    const yes = value > node.threshold
    path.push({ feature: node.feature, threshold: node.threshold, value, yes })
    i = yes ? node.right : node.left
    node = tree.nodes[i]
  }
  const n = node.n0 + node.n1
  return { probability: node.n1 / n, n0: node.n0, n1: node.n1, n, path }
}

export function clickPercent(x) {
  return Math.round(predictClick(x).probability * 100)
}

// Turns one step of the path into a short question and answer for the screen.
export function describeStep(step) {
  const label = FEATURE_LABEL[step.feature]
  // a yes adds risk for every exposure, but lowers it for the quiz
  const risky = step.feature === 'awareness' ? !step.yes : step.yes
  if (step.feature === 'unresolved_breaches') {
    const limit = Math.floor(step.threshold) + 1
    return { question: `${label}: ${limit} or more?`, answer: step.yes ? 'Yes' : 'No', risky, detail: `you have ${step.value}` }
  }
  if (step.feature === 'awareness') {
    const limit = Math.floor(step.threshold) + 1
    return { question: `Quiz: ${limit} or more of 4 right?`, answer: step.yes ? 'Yes' : 'No', risky, detail: `you got ${step.value}` }
  }
  return { question: `${label}?`, answer: step.yes ? 'Yes' : 'No', risky }
}

// ---------- k-NN recommender: how useful each fix is for people like you ----------

const scale = (feature, value) => value / knn.featureRange[feature]

// match = 1 - average gap over the features, on a 0 to 1 scale per feature
function match(xScaled, user) {
  let gap = 0
  user.x.forEach((v, j) => {
    gap += Math.abs(xScaled[j] - scale(knn.features[j], v))
  })
  return 1 - gap / user.x.length
}

// Returns the predicted star rating (1 to 5) of every fix, from the K most similar users
// who needed that fix, and how many of them rated it.
export function predictRatings(x) {
  const xScaled = knn.features.map((f) => scale(f, x[f]))
  const neighbors = knn.users
    .map((user) => ({ user, sim: match(xScaled, user) }))
    .sort((a, b) => b.sim - a.sim)
    .slice(0, knn.k)

  const ratings = {}
  knn.fixes.forEach((fix, j) => {
    const voters = neighbors.filter((n) => n.user.r[j] != null)
    const weight = voters.reduce((s, n) => s + n.sim, 0)
    ratings[fix] = weight
      ? { stars: voters.reduce((s, n) => s + n.sim * n.user.r[j], 0) / weight, voters: voters.length }
      : null
  })
  const avgMatch = neighbors.reduce((s, n) => s + n.sim, 0) / neighbors.length
  return { ratings, k: knn.k, avgMatch }
}

// Average rating of every fix over all shipped users, for the rare profile
// where none of the K neighbors needed that fix.
const averageRating = Object.fromEntries(
  knn.fixes.map((fix, j) => {
    const rated = knn.users.map((u) => u.r[j]).filter((v) => v != null)
    return [fix, rated.reduce((s, v) => s + v, 0) / rated.length]
  })
)

// ---------- fix plan: both models together ----------

// Every 10 points of click chance a fix removes count as one extra star.
const DROP_PER_STAR = 10

export function rankFixes(findings, fixedIds, attackFindingIds, dismissedIds = [], awareness) {
  const x = featuresFor(findings, fixedIds, awareness)
  const now = predictClick(x).probability * 100
  const { ratings } = predictRatings(x)

  return findings
    .filter((f) => !fixedIds.includes(f.id) && !dismissedIds.includes(f.id))
    .map((f) => {
      const after = predictClick(featuresFor(findings, [...fixedIds, f.id], awareness)).probability * 100
      const drop = Math.max(0, Math.round(now - after))
      const rating = ratings[f.id]
      const stars = rating ? rating.stars : averageRating[f.id]
      return {
        ...f,
        inAttack: attackFindingIds.includes(f.id),
        stars,
        voters: rating ? rating.voters : 0,
        drop,
        clickAfter: Math.round(after),
        priority: stars + drop / DROP_PER_STAR,
      }
    })
    .sort((a, b) => b.priority - a.priority || b.weight - a.weight)
}

export function explainRecommendation(fix) {
  const reasons = [
    fix.voters > 0
      ? `people with a profile like yours rated it ${fix.stars.toFixed(1)} of 5`
      : `nobody with a close profile needed this fix, so it gets its average rating, ${fix.stars.toFixed(1)} of 5`,
  ]
  if (fix.drop > 0) reasons.push(`it lowers your predicted click chance by ${fix.drop} points`)
  else reasons.push('it does not change your predicted click chance on its own, but removes a detail an attacker can use')
  if (fix.inAttack) reasons.push('it is used in your simulated attack')
  if (fix.effort <= 5) reasons.push(`it takes about ${fix.effort} min`)
  const text = reasons.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1) + '.'
}
