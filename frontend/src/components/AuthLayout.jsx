import { Zap, BookOpen, Brain, ChartNoAxesCombined, Sparkles } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children, mode = 'login' }) {
  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand">
          <span className="brand-mark"><Zap size={19} fill="currentColor" /></span>
          <span className="brand-name">Flash<span>Learn</span></span>
        </div>
        <div className="auth-story">
          <span className="auth-kicker"><Sparkles size={14} /> LEARN AT YOUR OWN PACE</span>
          <h2>{mode === 'register' ? 'Build a learning habit that sticks.' : 'Make every study session count.'}</h2>
          <p>Turn what you need to remember into small, focused moments of learning.</p>
          <div className="auth-art" aria-hidden="true">
            <div className="art-sparkle sparkle-one">✦</div>
            <div className="art-sparkle sparkle-two">✧</div>
            <div className="art-card art-card-back"><span>FLASHCARD</span><i /><i /><i /></div>
            <div className="art-card art-card-front">
              <span className="art-card-label">QUICK REVIEW</span>
              <strong>What helps you remember?</strong>
              <div className="art-answer"><span><BookOpen size={16} /></span> Active recall</div>
              <div className="art-card-progress"><i /></div>
            </div>
            <div className="art-check"><span>✓</span></div>
          </div>
          <div className="auth-feature-row">
            <span><BookOpen size={15} /> Flashcards</span>
            <span><Brain size={15} /> Practice quizzes</span>
            <span><ChartNoAxesCombined size={15} /> Your progress</span>
          </div>
        </div>
        <div className="auth-encouragement">
          <strong>Every card is a step forward.</strong>
          <span>Keep showing up for yourself.</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-help">Need help? <span>Support</span></div>
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-mark"><Zap size={18} fill="currentColor" /></span>
            <span className="brand-name">Flash<span>Learn</span></span>
          </div>
          <div className="auth-form-heading">
            <span className="eyebrow">WELCOME TO FLASHLEARN</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
        <div className="auth-footer">
          <span>© 2026 FlashLearn</span>
          <div><span>Privacy policy</span><span>Terms</span></div>
        </div>
      </section>
    </div>
  );
}
