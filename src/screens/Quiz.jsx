import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react'
import { findings, quizQuestions } from '../data/mockData.js'
import { clickPercent, featuresFor } from '../services/model.js'
import { useAppState } from '../state/AppState.jsx'
import { PageHeader } from '../components/ui.jsx'

export default function Quiz() {
  const { fixedIds, probability, quizScore, setQuizScore } = useAppState()
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const [before] = useState(probability)
  const [previous] = useState(quizScore)

  const question = quizQuestions[index]

  function choose(choice) {
    if (picked) return
    setPicked(choice)
    if (choice === question.answer) setCorrect((c) => c + 1)
  }

  function next() {
    if (index + 1 < quizQuestions.length) {
      setIndex(index + 1)
      setPicked(null)
      return
    }
    setQuizScore(correct)
    setFinished(true)
  }

  function restart() {
    setIndex(0)
    setPicked(null)
    setCorrect(0)
    setFinished(false)
  }

  if (finished) {
    const after = clickPercent(featuresFor(findings, fixedIds, correct))
    return (
      <>
        <PageHeader title="Quiz result" back />
        <div className="card" style={{ textAlign: 'center' }}>
          {correct >= 3 ? <ShieldCheck size={40} color="var(--accent)" /> : <ShieldAlert size={40} color="var(--medium)" />}
          <h2 style={{ margin: '10px 0 4px' }}>{correct} of {quizQuestions.length} right</h2>
          <p className="small muted" style={{ margin: 0 }}>
            {correct >= 3
              ? 'You spot most tricks. Attackers will need a very convincing email.'
              : 'Some tricks got past you. The red flags in your simulated attack are a good place to practise.'}
          </p>
        </div>
        <div className="stat-grid" style={{ marginTop: 12 }}>
          <div className="stat">
            <div className="label">Click chance before</div>
            <div className="num">{before}%</div>
            <div className="hint">{previous == null ? 'average quiz result assumed' : `with your last result, ${previous} of 4`}</div>
          </div>
          <div className="stat">
            <div className="label">With your result</div>
            <div className="num" style={{ color: after > 50 ? 'var(--high)' : 'var(--accent)' }}>{after}%</div>
            <div className="hint">saved to your prediction</div>
          </div>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          The decision tree uses your quiz result together with your exposures. The same exposures are riskier for someone
          who has trouble spotting phishing.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/home')}>Back to home</button>
        <div className="row" style={{ gap: 10, marginTop: 10 }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={restart}>Try again</button>
          <Link to="/attack" className="btn btn-secondary" style={{ flex: 1 }}>See your attack</Link>
        </div>
      </>
    )
  }

  const right = picked === question.answer
  return (
    <>
      <PageHeader title="Real or phishing?" subtitle={`Email ${index + 1} of ${quizQuestions.length}`} back />
      <div className="quiz-progress" aria-hidden="true">
        {quizQuestions.map((q, i) => <span key={q.id} className={i <= index ? 'on' : ''} />)}
      </div>

      <div className="quiz-email">
        <div className="from"><strong style={{ color: 'var(--text)' }}>{question.fromName}</strong> &lt;{question.fromAddress}&gt;</div>
        <div className="subject">{question.subject}</div>
        <p>{question.body}</p>
      </div>

      <div className="quiz-choices">
        <button
          className={'btn ' + (picked === 'real' ? 'btn-primary' : 'btn-secondary')}
          onClick={() => choose('real')}
        >
          Real
        </button>
        <button
          className={'btn ' + (picked === 'phishing' ? 'btn-primary' : 'btn-secondary')}
          onClick={() => choose('phishing')}
        >
          Phishing
        </button>
      </div>

      {picked && (
        <>
          <div className={'quiz-result ' + (right ? 'right' : 'wrong')}>
            <div className="row" style={{ gap: 8 }}>
              {right ? <CheckCircle2 size={18} color="var(--accent)" /> : <XCircle size={18} color="var(--high)" />}
              <strong>{right ? 'Right' : 'Not quite'}: this one is {question.answer}</strong>
            </div>
            <p className="small muted" style={{ margin: '6px 0 0' }}>{question.explain}</p>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={next}>
            {index + 1 < quizQuestions.length ? 'Next email' : 'See my result'}
          </button>
        </>
      )}
    </>
  )
}
