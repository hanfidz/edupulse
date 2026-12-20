import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Calendar,
  UserCheck,
  Timer,
  Wallet,
  PiggyBank,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, Lang } from '../context/LanguageContext';
import { EduPulseLogo } from '../components/ui';

export function LandingPage() {
  const { user } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const features = [
    {
      icon: BookOpen,
      title: 'Academic Progress Tracking',
      desc: 'Organize semesters, subjects, credit hours, and assessment grades in one structured workspace.',
    },
    {
      icon: CheckSquare,
      title: 'Assignment & Deadline Manager',
      desc: 'Track coursework, quizzes, and projects with priority tags, overdue alerts, and automated reminders.',
    },
    {
      icon: Calendar,
      title: 'Personal Timetable',
      desc: 'Build your weekly class schedule with automatic overlap detection so you never double-book.',
    },
    {
      icon: UserCheck,
      title: 'Attendance Tracking',
      desc: 'Log Present, Late, Absent, and Excused classes with transparent percentage calculations.',
    },
    {
      icon: Timer,
      title: 'Study Timer & Pomodoro',
      desc: 'Stay focused with built-in Pomodoro sessions, daily study goals, and streak tracking.',
    },
    {
      icon: Wallet,
      title: 'Personal Finance & Expenses',
      desc: 'Track bank accounts, e-wallets, cash, income, expenses, and transfers with integer-sen accuracy.',
    },
    {
      icon: PiggyBank,
      title: 'Budget & Savings Goals',
      desc: 'Set savings targets and reserve funds so your emergency or goal savings are never accidentally spent.',
    },
    {
      icon: TrendingUp,
      title: 'Daily Safe-to-Spend',
      desc: 'Know exactly how much you can safely spend today based on balances, reserved savings, and days left.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--beige)', color: 'var(--text-main)' }}>
      {/* Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '0.9rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <a href="#home" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <EduPulseLogo size={38} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--navy)', lineHeight: 1.1 }}>
                EduPulse
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Your Academic Life, Organized.
              </div>
            </div>
          </a>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', fontSize: '0.92rem', fontWeight: 500 }}>
            <a href="#home" style={{ color: 'var(--navy)' }}>{t('nav.home')}</a>
            <a href="#features" style={{ color: 'var(--navy)' }}>{t('nav.features')}</a>
            <a href="#about" style={{ color: 'var(--navy)' }}>{t('nav.about')}</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <select
              className="form-select"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Select language"
              style={{ width: 'auto', padding: '0.32rem 0.6rem', fontSize: '0.8rem' }}
            >
              <option value="en">EN</option>
              <option value="ms">BM</option>
              <option value="ar">AR</option>
            </select>
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn btn-primary btn-sm">
                {t('nav.dashboard')} <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" style={{ padding: '4.5rem 1.5rem 3.5rem', maxWidth: 1200, margin: '0 auto' }}>
        <div className="grid grid-2" style={{ alignItems: 'center', gap: '2.5rem' }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.35rem 0.8rem',
                borderRadius: 999,
                backgroundColor: 'var(--sky-light)',
                color: 'var(--navy)',
                fontSize: '0.8rem',
                fontWeight: 600,
                marginBottom: '1rem',
              }}
            >
              <Sparkles size={14} color="var(--teal)" /> {t('hero.badge')}
            </div>
            <h1
              style={{
                fontSize: 'clamp(2rem, 4vw, 3rem)',
                fontWeight: 800,
                color: 'var(--navy)',
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                marginBottom: '1rem',
              }}
            >
              {t('hero.title')}
            </h1>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', marginBottom: '1.75rem', maxWidth: 540 }}>
              {t('hero.subtitle')}
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.75rem 1.4rem' }}>
                {t('hero.ctaPrimary')} <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="btn btn-outline" style={{ padding: '0.75rem 1.4rem', backgroundColor: 'var(--white)' }}>
                {t('hero.ctaSecondary')}
              </Link>
            </div>
          </div>

          {/* Interactive-style Preview Card */}
          <div
            className="card"
            style={{
              padding: '1.75rem',
              borderRadius: 18,
              backgroundColor: 'var(--white)',
              boxShadow: '0 16px 40px rgba(47, 65, 86, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Today&apos;s Safe-to-Spend</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--navy)' }}>RM16.67</div>
              </div>
              <span className="badge badge-success">On Track</span>
            </div>
            <div className="progress-track" style={{ marginBottom: '1.25rem' }}>
              <div className="progress-fill" style={{ width: '68%' }} />
            </div>
            <div className="grid grid-2" style={{ gap: '0.75rem' }}>
              <div style={{ padding: '0.85rem', borderRadius: 10, backgroundColor: 'var(--beige)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Upcoming Deadline</div>
                <div style={{ fontWeight: 600, color: 'var(--navy)', marginTop: 2 }}>Data Structures Lab</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--warning)' }}>Due Tomorrow</div>
              </div>
              <div style={{ padding: '0.85rem', borderRadius: 10, backgroundColor: 'var(--sky-light)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--navy)' }}>Study Streak</div>
                <div style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--navy)', marginTop: 2 }}>7 Days</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--teal)' }}>Pomodoro Active</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" style={{ backgroundColor: 'var(--white)', padding: '3.5rem 1.5rem', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--navy)', marginBottom: '0.75rem' }}>
            About EduPulse
          </h2>
          <p style={{ fontSize: '1.02rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
            EduPulse is an independent, all-in-one student productivity and personal finance management platform.
            Unlike complicated institutional portals, EduPulse is built specifically for individual students—keeping
            your academic records, study habits, and personal finances private, organized, and actionable.
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" style={{ padding: '4rem 1.5rem', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--navy)', marginBottom: '0.5rem' }}>
            Everything You Need to Succeed
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Designed for clarity, speed, and everyday student life.
          </p>
        </div>

        <div className="grid grid-4" style={{ gap: '1.25rem' }}>
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: 'var(--sky-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--teal)',
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--navy)' }}>{f.title}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works & Benefits */}
      <section style={{ backgroundColor: 'var(--navy)', color: 'var(--white)', padding: '4rem 1.5rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div className="grid grid-2" style={{ gap: '2.5rem', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>How EduPulse Works</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {[
                  ['1. Create Your Student Account', 'Register in seconds and set your semester, currency, and timezone.'],
                  ['2. Add Subjects & Accounts', 'Organize your classes, deadlines, and personal bank/e-wallet balances.'],
                  ['3. Stay Ahead Every Day', 'Use your dashboard, Pomodoro timer, and daily safe-to-spend guide.'],
                ].map(([title, desc]) => (
                  <div key={title} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <CheckCircle2 size={20} color="#C8D9E6" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{title}</div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--sky)' }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: 'var(--white)' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={22} color="#C8D9E6" /> Why Students Love EduPulse
              </h3>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.92rem', color: 'var(--sky)' }}>
                <li>&bull; Never miss an assignment deadline with automated reminders.</li>
                <li>&bull; Avoid overspending before the end of the month.</li>
                <li>&bull; Keep your personal academic and financial data completely private.</li>
                <li>&bull; Works seamlessly on desktop, tablet, and mobile.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ padding: '4rem 1.5rem', textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
        <h2 style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--navy)', marginBottom: '0.75rem' }}>
          Ready to Organize Your Semester?
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          Join EduPulse today and take control of your studies, schedule, and student budget.
        </p>
        <Link to="/register" className="btn btn-primary" style={{ padding: '0.85rem 1.75rem', fontSize: '1rem' }}>
          Create Your Free Account <ArrowRight size={18} />
        </Link>
      </section>

      {/* Footer */}
      <footer style={{ backgroundColor: 'var(--white)', borderTop: '1px solid var(--border)', padding: '2rem 1.5rem' }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
          }}
        >
          <div>
            <strong style={{ color: 'var(--navy)' }}>EduPulse</strong> &mdash; Your Academic Life, Organized.
          </div>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </div>
          <div>&copy; {new Date().getFullYear()} EduPulse. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
