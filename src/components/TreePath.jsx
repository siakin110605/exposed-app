import { describeStep } from '../services/model.js'

// The questions the decision tree asked to reach a prediction, top to bottom,
// and the leaf the person landed in.
export default function TreePath({ prediction, quizTaken }) {
  const { path, n0, n1, n, probability } = prediction
  const firstQuizStep = path.findIndex((step) => step.feature === 'awareness')
  return (
    <div className="tree-path">
      {path.map((step, i) => {
        const { question, answer, risky, detail } = describeStep(step)
        const assumed = i === firstQuizStep && !quizTaken
        return (
          <div key={i} className="tree-step">
            <span className="tree-dot" />
            <span className="grow small">{question}</span>
            <span className={'tree-answer ' + (risky ? 'yes' : 'no')}>{answer}</span>
            {(assumed || (detail && !(step.feature === 'awareness' && !quizTaken))) && (
              <div className="tree-detail small muted">
                {assumed ? 'quiz not taken yet, the average result (2) is used' : detail}
              </div>
            )}
          </div>
        )
      })}
      <div className="tree-leaf small">
        <strong>{n1} of {n}</strong> similar people in the training data clicked ({n0} did not), so the predicted chance
        is <strong>{Math.round(probability * 100)}%</strong>.
      </div>
    </div>
  )
}
