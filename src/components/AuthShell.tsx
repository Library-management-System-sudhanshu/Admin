import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Armchair, BookOpen, Check, Users } from 'lucide-react';
import '../pages/Login.css';

interface AuthShellProps {
  children: React.ReactNode;
}

/** Shared split-screen shell matching the Login page layout and theme. */
export default function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="login-page-container login-home-theme">
      <header className="login-topbar">
        <Link to="/" className="login-wordmark" aria-label="Trishul home">
          <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <rect width="40" height="40" rx="12" fill="currentColor" />
            <path d="M12 12v8c0 5 3.5 7 8 7s8-2 8-7v-8M20 10v22" stroke="white" strokeWidth="2.7" strokeLinecap="round" />
            <path d="m9 15 3-3 3 3m10 0 3-3 3 3m-14-2 3-3 3 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>trishul<span className="login-brand-dot">.</span></span>
        </Link>
        <Link to="/" className="login-back-link">Back to home <ArrowUpRight size={15} /></Link>
      </header>

      <aside className="login-brand-side">
        <div className="brand-hero-content">
          <span className="login-eyebrow"><span /> A LITTLE MORE ORGANISED.</span>
          <h1 className="brand-headline">Your space.<br />Your people.<br /><span>All together.</span></h1>
          <p className="brand-description">A calmer way to run your study hall. Bring your students, seats and everyday tasks into one thoughtful workspace.</p>
        </div>

        <div className="login-preview" aria-label="Illustrative workspace preview with sample seat data">
          <div className="login-preview-heading"><span><BookOpen size={16} /> The reading room</span><span className="login-demo-label">SAMPLE PREVIEW</span></div>
          <div className="login-preview-meta"><span>Room 01 <span> / Morning shift</span></span><span><i /> 12 seats available</span></div>
          <div className="login-room-grid" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className={`login-room-seat ${i % 4 < 2 ? 'is-taken' : ''}`}>
                <Armchair size={17} strokeWidth={1.5} />
                <span>A{String(i + 1).padStart(2, '0')}</span>
              </div>
            ))}
          </div>
          <div className="login-preview-bottom"><span><i /> Available <i /> Occupied</span><span>24 seats · One clear view</span></div>
          <div className="login-member-note">
            <span className="login-member-icon"><Users size={18} /></span>
            <div><strong>Everything in its place.</strong><span>Students. Seats. A calmer day.</span></div>
            <span className="login-note-check"><Check size={14} /></span>
          </div>
        </div>

        <div className="login-feature-note">
          <span><Check size={14} /> Seat planning</span>
          <span><Check size={14} /> Fee tracking</span>
          <span><Check size={14} /> Student records</span>
        </div>
      </aside>

      <div className="login-auth-side">
        <div className="auth-card">
          {children}
        </div>
      </div>
    </div>
  );
}
