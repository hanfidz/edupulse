import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Pencil, X, Check } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';

interface Assignment {
  id: string;
  subject_id: string | null;
  subject_name?: string;
  title: string;
  description: string;
  assignment_type: string;
  due_date: string;
  priority: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  progress?: number;
}

interface Subject {
  id: string;
  name: string;
}

export function AssignmentsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<Assignment[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'urgent' | 'overdue' | 'completed'>('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState('Assignment');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState<'Not Started' | 'In Progress' | 'Completed'>('Not Started');
  const [progress, setProgress] = useState(0);
  const [description, setDescription] = useState('');

  const load = async () => {
    const [aRes, sRes] = await Promise.all([
      apiFetch<{ assignments: Assignment[] }>('/api/assignments'),
      apiFetch<{ subjects: Subject[] }>('/api/academic/subjects'),
    ]);
    setItems(aRes.assignments);
    setSubjects(sRes.subjects);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubjectId('');
    setType('Assignment');
    setDueDate('');
    setPriority('Medium');
    setStatus('Not Started');
    setProgress(0);
    setDescription('');
  };

  const startEdit = (a: Assignment) => {
    setEditingId(a.id);
    setTitle(a.title);
    setSubjectId(a.subject_id || '');
    setType(a.assignment_type);
    setDueDate(a.due_date);
    setPriority(a.priority);
    setStatus(a.status);
    setProgress(a.status === 'Completed' ? 100 : (a.progress ?? 0));
    setDescription(a.description || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      subject_id: subjectId || null,
      assignment_type: type,
      due_date: dueDate,
      priority,
      status,
      progress: status === 'Completed' ? 100 : status === 'Not Started' ? 0 : progress,
      description,
    };
    if (editingId) {
      await apiFetch(`/api/assignments/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/api/assignments', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetForm();
    load();
  };

  const updateProgress = async (a: Assignment, nextProgress: number) => {
    const nextStatus = nextProgress === 100 ? 'Completed' : nextProgress === 0 ? 'Not Started' : 'In Progress';
    await apiFetch(`/api/assignments/${a.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus, progress: nextProgress }),
    });
    load();
  };

  const toggleComplete = async (a: Assignment) => {
    const next = a.status === 'Completed' ? 'In Progress' : 'Completed';
    const nextProg = next === 'Completed' ? 100 : 50;
    await apiFetch(`/api/assignments/${a.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next, progress: nextProg }),
    });
    load();
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const soonStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  // Overall progress strictly from actual D1 records
  const totalCount = items.length;
  const completedCount = items.filter((a) => a.status === 'Completed').length;
  const inProgressCount = items.filter((a) => a.status === 'In Progress').length;
  const notStartedCount = items.filter((a) => a.status === 'Not Started').length;
  const avgProgress =
    totalCount > 0
      ? Math.round(
          items.reduce((sum, a) => sum + (a.status === 'Completed' ? 100 : (a.progress ?? 0)), 0) / totalCount
        )
      : 0;

  const filtered = items.filter((a) => {
    if (search && !a.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'completed') return a.status === 'Completed';
    if (filter === 'overdue') return a.status !== 'Completed' && a.due_date < todayStr;
    if (filter === 'urgent') return a.status !== 'Completed' && a.priority === 'Urgent';
    if (filter === 'upcoming') return a.status !== 'Completed' && a.due_date >= todayStr;
    return true;
  });

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('assign.title')}</h1>
          <p className="page-subtitle">{t('assign.subtitle')}</p>
        </div>
      </div>

      {/* Overall Progress Summary */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">
          <span>Overall Assignment Progress</span>
          <span style={{ color: 'var(--text-link)', fontWeight: 700 }}>{avgProgress}%</span>
        </div>
        <div className="progress-track" style={{ height: 12, marginBottom: '0.8rem' }}>
          <div className="progress-fill" style={{ width: `${avgProgress}%`, backgroundColor: avgProgress === 100 ? 'var(--accent-mint)' : 'var(--teal)' }} />
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          <span>Total: <strong style={{ color: 'var(--text-heading)' }}>{totalCount}</strong></span>
          <span>Not Started: <strong style={{ color: 'var(--text-heading)' }}>{notStartedCount}</strong></span>
          <span>In Progress: <strong style={{ color: 'var(--warning)' }}>{inProgressCount}</strong></span>
          <span>Completed: <strong style={{ color: 'var(--success)' }}>{completedCount}</strong></span>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">
            <span>{editingId ? 'Edit Assignment' : t('assign.addTitle')}</span>
            {editingId && (
              <button className="btn btn-outline btn-sm" onClick={resetForm}>
                <X size={14} /> {t('common.cancel')}
              </button>
            )}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{t('assign.titleLabel')}</label>
              <input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Lab Report 3" />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('common.subject')}</label>
                <select className="form-select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">{t('common.general')}</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t('common.type')}</label>
                <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                  {['Assignment', 'Coursework', 'Project', 'Quiz', 'Test', 'Presentation', 'Report', 'Other'].map((ty) => (
                    <option key={ty} value={ty}>{t(`type.${ty}`)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('assign.dueDate')}</label>
                <input type="date" className="form-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('assign.priority')}</label>
                <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                    <option key={p} value={p}>{t(`priority.${p}`)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('common.status')}</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => {
                    const next = e.target.value as 'Not Started' | 'In Progress' | 'Completed';
                    setStatus(next);
                    if (next === 'Completed') setProgress(100);
                    else if (next === 'Not Started') setProgress(0);
                    else if (progress === 0 || progress === 100) setProgress(50);
                  }}
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress ({progress}%)</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setProgress(val);
                    if (val === 100) setStatus('Completed');
                    else if (val === 0) setStatus('Not Started');
                    else setStatus('In Progress');
                  }}
                  style={{ width: '100%', marginTop: 8 }}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{t('assign.descOpt')}</label>
              <textarea className="form-textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary">
              {editingId ? <><Check size={16} /> Update Assignment</> : <><Plus size={16} /> {t('assign.addTitle')}</>}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-title">
            <span>{t('assign.listTitle')} ({filtered.length})</span>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            {(['all', 'upcoming', 'urgent', 'overdue', 'completed'] as const).map((f) => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilter(f)}
              >
                {t(`assign.filter.${f}`)}
              </button>
            ))}
          </div>
          <input
            className="form-input"
            placeholder={t('assign.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginBottom: '0.9rem' }}
          />

          {filtered.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>{t('assign.noMatch')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {filtered.map((a) => {
                const isOverdue = a.status !== 'Completed' && a.due_date < todayStr;
                const isDueSoon = a.status !== 'Completed' && !isOverdue && a.due_date <= soonStr;
                const pct = a.status === 'Completed' ? 100 : (a.progress ?? 0);
                return (
                  <div
                    key={a.id}
                    className={isOverdue ? 'assignment-overdue-blink' : isDueSoon ? 'assignment-urgent-blink' : ''}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      backgroundColor: isOverdue ? 'var(--danger-bg)' : 'var(--bg-surface)',
                      opacity: a.status === 'Completed' ? 0.8 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 600, textDecoration: a.status === 'Completed' ? 'line-through' : 'none' }}>
                          {a.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {a.subject_name || t('common.general')} &middot; {t(`type.${a.assignment_type}`)} &middot; {t('dash.duePrefix')} {a.due_date}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span className={`badge ${a.priority === 'Urgent' || isOverdue ? 'badge-danger' : a.priority === 'High' ? 'badge-warning' : 'badge-sky'}`}>
                          {isOverdue ? t('status.Overdue') : t(`priority.${a.priority}`)}
                        </span>
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(a)} title="Edit">
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleComplete(a)} title={t('assign.toggleComplete')}>
                          <CheckCircle2 size={15} color={a.status === 'Completed' ? 'var(--success)' : 'currentColor'} />
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiFetch(`/api/assignments/${a.id}`, { method: 'DELETE' });
                            load();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Individual Progress Bar */}
                    <div style={{ marginTop: '0.65rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <span>{a.status}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="progress-track" style={{ height: 7 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct === 100 ? 'var(--accent-mint)' : pct > 0 ? 'var(--teal)' : 'var(--border)',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.45rem' }}>
                        {[0, 25, 50, 75, 100].map((val) => (
                          <button
                            key={val}
                            type="button"
                            className={`btn btn-sm ${pct === val ? 'btn-secondary' : 'btn-outline'}`}
                            style={{ padding: '0.18rem 0.45rem', fontSize: '0.7rem' }}
                            onClick={() => updateProgress(a, val)}
                          >
                            {val}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
