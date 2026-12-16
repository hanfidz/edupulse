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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatMoney } from '../lib/api';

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

export function DashboardPage() {
  const { user } = useAuth();
  const [subjectsCount, setSubjectsCount] = useState(0);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [todayClasses, setTodayClasses] = useState<TimetableItem[]>([]);
  const [finance, setFinance] = useState<FinanceOverview | null>(null);
  const [attendanceAvg, setAttendanceAvg] = useState<number>(100);

  useEffect(() => {
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    Promise.all([
      apiFetch<{ subjects: unknown[] }>('/api/academic/subjects').then((r) => setSubjectsCount(r.subjects.length)),
      apiFetch<{ assignments: AssignmentItem[] }>('/api/assignments').then((r) => setAssignments(r.assignments)),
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
    ]).catch(() => {});
  }, []);

  const upcoming = assignments.filter((a) => a.status !== 'Completed').slice(0, 5);
  const completedCount = assignments.filter((a) => a.status === 'Completed').length;
  const currency = user?.currency || 'MYR';
  const todayFormatted = new Date().toLocaleDateString('en-MY', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.full_name}</h1>
          <p className="page-subtitle">
            {todayFormatted} &middot; {user?.current_semester || 'Current Semester'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/assignments" className="btn btn-primary btn-sm">
            <Plus size={16} /> Add Assignment
          </Link>
          <Link to="/transactions" className="btn btn-secondary btn-sm">
            <Plus size={16} /> Add Transaction
          </Link>
          <Link to="/academics" className="btn btn-outline btn-sm">
            <Plus size={16} /> Add Subject
          </Link>
        </div>
      </div>

      {/* Top Overview Cards */}
      <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <BookOpen size={15} color="var(--teal)" /> Total Subjects
          </div>
          <div className="stat-value">{subjectsCount}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Attendance: {attendanceAvg}%
          </div>
        </div>

        <div className="card">
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckSquare size={15} color="var(--teal)" /> Assignments
          </div>
          <div className="stat-value">{upcoming.length} Upcoming</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {completedCount} completed
          </div>
        </div>

        <div className="card">
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Wallet size={15} color="var(--teal)" /> Total Balance
          </div>
          <div className="stat-value">
            {finance ? formatMoney(finance.total_balance_sen, currency) : '—'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Reserved: {finance ? formatMoney(finance.reserved_savings_sen, currency) : '—'}
          </div>
        </div>

        <div className="card" style={{ backgroundColor: 'var(--sky-light)', borderColor: 'var(--sky)' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--navy)' }}>
            <TrendingUp size={15} color="var(--teal)" /> Daily Safe-to-Spend
          </div>
          <div className="stat-value">
            {finance ? formatMoney(finance.daily_safe_to_spend_sen, currency) : '—'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--navy)' }}>
            Recommended today
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-title">
            <span>Upcoming Deadlines</span>
            <Link to="/assignments" style={{ fontSize: '0.8rem', color: 'var(--teal)' }}>
              View all
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No upcoming assignments. You&apos;re all caught up!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {upcoming.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--beige)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--navy)' }}>{a.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {a.subject_name || 'General'} &middot; Due {a.due_date}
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
                    {a.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Today&apos;s Classes</span>
            <Link to="/timetable" style={{ fontSize: '0.8rem', color: 'var(--teal)' }}>
              Full timetable
            </Link>
          </div>
          {todayClasses.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No classes scheduled for today.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {todayClasses.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--beige)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--navy)' }}>
                      {c.subject_name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {c.location || 'No location'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 500, color: 'var(--teal)' }}>
                    <Clock size={14} />
                    {c.start_time} – {c.end_time}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/timetable" className="btn btn-outline btn-sm">
              <Calendar size={15} /> View Timetable
            </Link>
            <Link to="/notifications" className="btn btn-outline btn-sm">
              <Bell size={15} /> Notifications
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
