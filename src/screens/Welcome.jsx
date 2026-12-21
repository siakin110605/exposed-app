import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Eye, Gauge, ShieldCheck } from 'lucide-react'
import { useAppState } from '../state/AppState.jsx'

const slides = [
  {
    icon: Eye,
    title: 'See yourself the way an attacker does',
    text: 'Exposed scans the public web for what anyone can learn about you: leaked emails, your employer, your routine, your phone number.',
  },
  {
    icon: Gauge,
    title: 'Get your Phishability Score',
    text: 'Our model predicts how likely you are to fall for a phishing message written just for you, and shows you that exact message.',
  },
  {
    icon: ShieldCheck,
    title: 'Fix what matters first',
    text: 'A personal fix plan ranks every exposure by what helped people like you and how much it lowers your predicted risk. Watch your score drop as you go.',
  },
]

export default function Welcome() {
  const [index, setIndex] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const { completeOnboarding } = useAppState()
  const navigate = useNavigate()

  const slide = slides[index]
  const Icon = slide.icon
  const isLast = index === slides.length - 1

  function next() {
    if (!isLast) return setIndex(index + 1)
    completeOnboarding()
    navigate('/setup')
  }

  return (
    <div className="onboarding">
      <div className="row spread">
        <span className="small mono" style={{ color: 'var(--accent)' }}>EXPOSED</span>
        {!isLast && (
          <button className="link-btn" onClick={() => setIndex(slides.length - 1)}>
            Skip
          </button>
        )}
      </div>

      <div className="art">
        <div className="hero-ring">
          <Icon size={84} strokeWidth={1.5} />
        </div>
      </div>

      <h1 style={{ textAlign: 'center' }}>{slide.title}</h1>
      <p className="muted" style={{ textAlign: 'center', margin: '8px 4px 0' }}>
        {slide.text}
      </p>

      <div className="dots">
        {slides.map((_, i) => (
          <span key={i} className={i === index ? 'active' : ''} />
        ))}
      </div>

      {isLast && (
        <button className="checkbox-row" onClick={() => setAgreed(!agreed)} style={{ marginBottom: 16 }}>
          <span className={'checkbox' + (agreed ? ' checked' : '')}>{agreed && <Check size={14} />}</span>
          I will only scan my own accounts. Exposed only checks public information and never logs in anywhere for me.
        </button>
      )}

      <button className="btn btn-primary" onClick={next} disabled={isLast && !agreed}>
        {isLast ? 'Get started' : 'Next'}
      </button>
    </div>
  )
}
