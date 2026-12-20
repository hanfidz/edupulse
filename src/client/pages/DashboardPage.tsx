import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Calendar,
  Wallet,
  Plus,
  Bell,
  Clock,
  TrendingUp,
  Flame,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch, formatMoney } from '../lib/api';
import { ProgressRing, SkeletonCard, EmptyState } from '../components/ui';

interface AssignmentItem {
  id: string;
  title: string;
  subject_name?: string;
  due_date: string;
  priority: string;
  status: string;
}

interface TimetableItem {
  id: string;
  subject_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  location: string;
}

interface FinanceOverview {
  total_balance_sen: number;
  reserved_savings_sen: number;
  monthly_income_sen: number;
  monthly_expense_sen: number;
  daily_safe_to_spend_sen: number;
}

interface TransactionItem {
  transaction_type: string;
  category: string;
  amount_sen: number;
}

interface ExamItem {
  id: string;
  subject_name: string;
  course_code: string;
  exam_date: string;
  start_time: string;
  venue: string;
  seat_number: string;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { prefs } = useTheme();
  const { lang, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [subjectsCount, setSubjectsCount] = useState(0);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [todayClasses, setTodayClasses] = useState<TimetableItem[]>([]);
  const [finance, setFinance] = useState<FinanceOverview | null>(null);
  const [attendanceAvg, setAttendanceAvg] = useState<number>(100);
  const [streak, setStreak] = useState(0);
  const [categorySpend, setCategorySpend] = useState<{ category: string; amount_sen: number }[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);

  useEffect(() => {
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    Promise.all([
      apiFetch<{ subjects: unknown[] }>('/api/academic/subjects').then((r) => setSubjectsCount(r.subjects.length)),
      apiFetch<{ assignments: AssignmentItem[] }>('/api/assignments').then((r) => {
        setAssignments(r.assignments);
        const soonStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
        const hasUrgent = r.assignments.some((a) => a.status !== 'Completed' && a.due_date <= soonStr);
        if (hasUrgent && !sessionStorage.getItem('ep_deadline_modal_seen')) {
          setShowDeadlineModal(true);
          sessionStorage.setItem('ep_deadline_modal_seen', '1');
        }
      }),
      apiFetch<{ entries: TimetableItem[] }>('/api/timetable').then((r) =>
        setTodayClasses(r.entries.filter((e) => e.day_of_week === todayName))
      ),
      apiFetch<FinanceOverview>('/api/finance/overview').then(setFinance),
      apiFetch<{ summary: { percentage: number }[] }>('/api/attendance/summary').then((r) => {
        if (r.summary.length > 0) {
          const avg = r.summary.reduce((acc, s) => acc + s.percentage, 0) / r.summary.length;
          setAttendanceAvg(Math.round(avg * 10) / 10);
        }
      }),
      apiFetch<{ streak: number }>('/api/study/sessions').then((r) => setStreak(r.streak)).catch(() => {}),
      apiFetch<{ exams: ExamItem[] }>('/api/exams').then((r) => setExams(r.exams)).catch(() => {}),
      apiFetch<{ transactions: TransactionItem[] }>('/api/finance/transactions')
        .then((r) => {
          const map: Record<string, number> = {};
          for (const tx of r.transactions) {
            if (tx.transaction_type === 'expense') {
              map[tx.category] = (map[tx.category] || 0) + tx.amount_sen;
            }
          }
          const sorted = Object.entries(map)
            .map(([category, amount_sen]) => ({ category, amount_sen }))
            .sort((a, b) => b.amount_sen - a.amount_sen)
            .slice(0, 5);
          setCategorySpend(sorted);
        })
        .catch(() => {}),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const upcoming = assignments.filter((a) => a.status !== 'Completed').slice(0, 5);
  const completedCount = assignments.filter((a) => a.status === 'Completed').length;
  const assignmentPct = assignments.length > 0 ? Math.round((completedCount / assignments.length) * 100) : 100;
  const currency = user?.currency || 'MYR';
  const locale = lang === 'ms' ? 'ms-MY' : lang === 'ar' ? 'ar-MY' : 'en-MY';
  const todayFormatted = new Date().toLocaleDateString(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const maxCategorySpend = categorySpend.length > 0 ? categorySpend[0].amount_sen : 1;
  const todayStr = new Date().toISOString().slice(0, 10);
  const soonStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const urgentAlerts = assignments.filter((a) => a.status !== 'Completed' && a.due_date <= soonStr);

  return (
    <div className="animate-fade-up">
      {showDeadlineModal && urgentAlerts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div className="card assignment-overdue-blink" style={{ maxWidth: 460, width: '100%', padding: '1.5rem' }}>
            <h2 className="card-title" style={{ color: 'var(--danger)' }}>
              {t('dash.urgentModalTitle')} ({urgentAlerts.length})
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
              {t('dash.urgentModalDesc')}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem', maxHeight: 220, overflowY: 'auto' }}>
              {urgentAlerts.map((a) => (
                <div key={a.id} style={{ padding: '0.6rem 0.75rem', borderRadius: 8, backgroundColor: 'var(--bg-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{a.title}</span>
                  <span className={`badge ${a.due_date < todayStr ? 'badge-danger' : 'badge-warning'}`}>
                    {a.due_date < todayStr ? t('status.Overdue') : `${t('dash.duePrefix')} ${a.due_date}`}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setShowDeadlineModal(false)}>
                {t('common.dismiss')}
              </button>
              <Link to="/assignments" className="btn btn-primary btn-sm" onClick={() => setShowDeadlineModal(false)}>
                {t('dash.viewAssignments')}
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">{t('dash.welcome')}, {user?.full_name}</h1>
          <p className="page-subtitle">
            {todayFormatted} &middot; {user?.current_semester || t('dash.currentSemesterFallback')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-sky" style={{ padding: '0.4rem 0.75rem' }}>
            <Flame size={14} color="var(--accent-amber)" /> {streak}{t('dash.streakSuffix')}
          </span>
          <Link to="/assignments" className="btn btn-primary btn-sm">
            <Plus size={16} /> {t('dash.addAssignment')}
          </Link>
          <Link to="/transactions" className="btn btn-secondary btn-sm">
            <Plus size={16} /> {t('dash.addTransaction')}
          </Link>
        </div>
      </div>

      {/* Top Overview Cards */}
      {loading ? (
        <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
          <div className="card card-interactive" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={15} color="var(--teal)" /> {t('dash.subjects')}
              </div>
              <div className="stat-value">{subjectsCount}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('dash.attendance')}</div>
            </div>
            <ProgressRing percentage={attendanceAvg} size={58} color="var(--accent-mint)" />
          </div>

          <div className="card card-interactive" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckSquare size={15} color="var(--teal)" /> {t('dash.assignments')}
              </div>
              <div className="stat-value">{upcoming.length} {t('dash.due')}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{completedCount} {t('dash.completedLower')}</div>
            </div>
            <ProgressRing percentage={assignmentPct} size={58} color="var(--accent-lavender)" />
          </div>

          <div className="card card-interactive">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Wallet size={15} color="var(--teal)" /> {t('dash.balance')}
            </div>
            <div className="stat-value">
              {finance ? formatMoney(finance.total_balance_sen, currency) : '—'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {t('dash.reserved')}: {finance ? formatMoney(finance.reserved_savings_sen, currency) : '—'}
            </div>
          </div>

          <div className="card card-interactive" style={{ backgroundColor: 'var(--sky-light)', borderColor: 'var(--sky)' }}>
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-heading)' }}>
              <TrendingUp size={15} color="var(--teal)" /> {t('dash.safeToSpend')}
            </div>
            <div className="stat-value">
              {finance ? formatMoney(finance.daily_safe_to_spend_sen, currency) : '—'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-link)', fontWeight: 600 }}>
              {t('dash.recommendedToday')}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-title">
            <span>{t('dash.upcomingDeadlines')}</span>
            <Link to="/assignments" style={{ fontSize: '0.82rem', color: 'var(--text-link)' }}>
              {t('common.viewAll')}
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={t('dash.allCaughtUp')}
              description={t('dash.noUpcoming')}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {upcoming.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {a.subject_name || t('common.general')} &middot; {t('dash.duePrefix')} {a.due_date}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      a.priority === 'Urgent'
                        ? 'badge-danger'
                        : a.priority === 'High'
                        ? 'badge-warning'
                        : 'badge-sky'
                    }`}
                  >
                    {t(`priority.${a.priority}`)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>{t('dash.todayClasses')}</span>
            <Link to="/timetable" style={{ fontSize: '0.82rem', color: 'var(--text-link)' }}>
              {t('dash.fullTimetable')}
            </Link>
          </div>
          {todayClasses.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title={t('dash.noClassesToday')}
              description={t('dash.enjoyFreeDay')}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {todayClasses.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.subject_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {c.location || t('common.noLocation')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-link)' }}>
                    <Clock size={14} />
                    {c.start_time} – {c.end_time}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '1.1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <Link to="/study" className="btn btn-outline btn-sm">
              <Clock size={15} /> {t('nav.study')}
            </Link>
            <Link to="/notifications" className="btn btn-outline btn-sm">
              <Bell size={15} /> {t('nav.notifications')}
            </Link>
          </div>
        </div>
      </div>

      {/* Upcoming Examinations Section */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <GraduationCap size={18} color="var(--teal)" /> Upcoming Examinations
          </span>
          <Link to="/exams" style={{ fontSize: '0.82rem', color: 'var(--text-link)' }}>
            Manage exams
          </Link>
        </div>
        {(() => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const upcomingExams = exams
            .map((ex) => {
              const target = new Date(ex.exam_date + 'T00:00:00');
              const daysLeft = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
              return { ...ex, daysLeft };
            })
            .filter((ex) => ex.daysLeft >= 0)
            .slice(0, 3);

          if (upcomingExams.length === 0) {
            return (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No upcoming examinations scheduled. Add them in Examination Timetable to see live countdowns.
              </p>
            );
          }

          return (
            <div className="grid grid-3" style={{ gap: '0.75rem' }}>
              {upcomingExams.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    padding: '0.85rem',
                    borderRadius: 10,
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{ex.subject_name}</div>
                    <span className={`badge ${ex.daysLeft <= 3 ? 'badge-danger' : ex.daysLeft <= 7 ? 'badge-warning' : 'badge-success'}`}>
                      {ex.daysLeft === 0 ? 'Today!' : ex.daysLeft === 1 ? '1d left' : `${ex.daysLeft}d left`}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {ex.exam_date} &middot; {ex.start_time}
                    {ex.venue ? ` · ${ex.venue}` : ''}
                    {ex.seat_number ? ` · Seat ${ex.seat_number}` : ''}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Spending by Category Chart */}
      <div className="card">
        <div className="card-title">
          <span>{t('dash.spendingByCategory')}</span>
          <Link to="/transactions" style={{ fontSize: '0.82rem', color: 'var(--text-link)' }}>
            {t('dash.manageTransactions')}
          </Link>
        </div>
        {categorySpend.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('dash.noExpensesYet')}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {categorySpend.map((item) => {
              const barColor = prefs.finance_colors[item.category] || 'var(--teal)';
              const widthPct = Math.max(6, Math.round((item.amount_sen / maxCategorySpend) * 100));
              return (
                <div key={item.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{t(`cat.${item.category}`)}</span>
                    <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(item.amount_sen, currency)}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${widthPct}%`, backgroundColor: barColor }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
