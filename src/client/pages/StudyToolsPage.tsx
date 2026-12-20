import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Flame, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';

interface StudySession {
  id: string;
  subject_name: string;
  duration_minutes: number;
  session_type: string;
  session_date: string;
}

interface StudyGoal {
  id: string;
  title: string;
  target_minutes: number;
  is_completed: number;
}

export function StudyToolsPage() {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'pomodoro' | 'focus' | 'short_break'>('pomodoro');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [subjectName, setSubjectName] = useState('General Study');
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [streak, setStreak] = useState(0);
  const [goals, setGoals] = useState<StudyGoal[]>([]);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalMins, setGoalMins] = useState('60');

  const modeMinutes = mode === 'pomodoro' ? 25 : mode === 'focus' ? 50 : 5;

  const load = async () => {
    const [sRes, gRes] = await Promise.all([
      apiFetch<{ sessions: StudySession[]; streak: number }>('/api/study/sessions'),
      apiFetch<{ goals: StudyGoal[] }>('/api/study/goals'),
    ]);
    setSessions(sRes.sessions);
    setStreak(sRes.streak);
    setGoals(gRes.goals);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          apiFetch('/api/study/sessions', {
            method: 'POST',
            body: JSON.stringify({
              subject_name: subjectName,
              duration_minutes: modeMinutes,
              session_type: mode,
            }),
          }).then(() => load());
          return modeMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, mode, modeMinutes, subjectName]);

  const switchMode = (next: 'pomodoro' | 'focus' | 'short_break') => {
    setRunning(false);
    setMode(next);
    setSecondsLeft((next === 'pomodoro' ? 25 : next === 'focus' ? 50 : 5) * 60);
  };

  const logManualSession = async () => {
    await apiFetch('/api/study/sessions', {
      method: 'POST',
      body: JSON.stringify({
        subject_name: subjectName,
        duration_minutes: modeMinutes,
        session_type: mode,
      }),
    });
    load();
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/study/goals', {
      method: 'POST',
      body: JSON.stringify({ title: goalTitle, target_minutes: Number(goalMins) }),
    });
    setGoalTitle('');
    load();
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('study.title')}</h1>
          <p className="page-subtitle">{t('study.subtitle')}</p>
        </div>
        <div className="badge badge-sky" style={{ padding: '0.45rem 0.9rem', fontSize: '0.88rem', gap: '0.4rem' }}>
          <Flame size={16} color="var(--warning)" /> {streak} {t('study.streakBadge')}
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <button className={`btn btn-sm ${mode === 'pomodoro' ? 'btn-primary' : 'btn-outline'}`} onClick={() => switchMode('pomodoro')}>
              {t('study.pomodoro')}
            </button>
            <button className={`btn btn-sm ${mode === 'focus' ? 'btn-primary' : 'btn-outline'}`} onClick={() => switchMode('focus')}>
              {t('study.deepFocus')}
            </button>
            <button className={`btn btn-sm ${mode === 'short_break' ? 'btn-primary' : 'btn-outline'}`} onClick={() => switchMode('short_break')}>
              {t('study.shortBreak')}
            </button>
          </div>

          <div style={{ fontSize: '4rem', fontWeight: 800, color: 'var(--text-heading)', fontVariantNumeric: 'tabular-nums', marginBottom: '1rem' }}>
            {mins}:{secs}
          </div>

          <div className="form-group" style={{ maxWidth: 280, margin: '0 auto 1.25rem' }}>
            <input
              className="form-input"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder={t('study.placeholder')}
              style={{ textAlign: 'center' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setRunning(!running)}>
              {running ? <><Pause size={17} /> {t('study.pause')}</> : <><Play size={17} /> {t('study.start')}</>}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(modeMinutes * 60);
              }}
            >
              <RotateCcw size={17} /> {t('study.reset')}
            </button>
            <button className="btn btn-secondary" onClick={logManualSession}>
              {t('study.logSession')}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <h2 className="card-title">{t('study.dailyGoals')}</h2>
            <form onSubmit={addGoal} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <input
                className="form-input"
                style={{ flex: 1, minWidth: 160 }}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder={t('study.goalPlaceholder')}
                required
              />
              <input
                type="number"
                className="form-input"
                style={{ width: 85 }}
                value={goalMins}
                onChange={(e) => setGoalMins(e.target.value)}
                min={10}
              />
              <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> {t('common.add')}</button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {goals.map((g) => (
                <div
                  key={g.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.6rem 0.75rem',
                    backgroundColor: 'var(--bg-subtle)',
                    borderRadius: 8,
                    opacity: g.is_completed ? 0.65 : 1,
                  }}
                >
                  <div style={{ textDecoration: g.is_completed ? 'line-through' : 'none', fontWeight: 500 }}>
                    {g.title} <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>({g.target_minutes}{t('common.min')})</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await apiFetch(`/api/study/goals/${g.id}/toggle`, {
                          method: 'PATCH',
                          body: JSON.stringify({ is_completed: !g.is_completed }),
                        });
                        load();
                      }}
                    >
                      <CheckCircle2 size={14} color={g.is_completed ? 'var(--success)' : 'currentColor'} />
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await apiFetch(`/api/study/goals/${g.id}`, { method: 'DELETE' });
                        load();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {goals.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('study.noGoals')}</p>}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">{t('study.recentSessions')}</h2>
            {sessions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('study.noSessions')}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {sessions.slice(0, 5).map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', padding: '0.4rem 0', borderBottom: '1px solid var(--border)' }}>
                    <span><strong>{s.subject_name}</strong> ({t(`study.mode.${s.session_type}`)})</span>
                    <span style={{ color: 'var(--text-link)', fontWeight: 600 }}>{s.duration_minutes} {t('common.min')} &middot; {s.session_date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
