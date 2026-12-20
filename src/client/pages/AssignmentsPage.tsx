import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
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
  status: string;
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

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState('Assignment');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/assignments', {
      method: 'POST',
      body: JSON.stringify({
        title,
        subject_id: subjectId || null,
        assignment_type: type,
        due_date: dueDate,
        priority,
        description,
      }),
    });
    setTitle('');
    setDescription('');
    load();
  };

  const toggleComplete = async (a: Assignment) => {
    const next = a.status === 'Completed' ? 'In Progress' : 'Completed';
    await apiFetch(`/api/assignments/${a.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  const todayStr = new Date().toISOString().slice(0, 10);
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

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">{t('assign.addTitle')}</h2>
          <form onSubmit={handleAdd}>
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
            <div className="form-group">
              <label className="form-label">{t('assign.descOpt')}</label>
              <textarea className="form-textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary"><Plus size={16} /> {t('assign.addTitle')}</button>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {filtered.map((a) => {
                const isOverdue = a.status !== 'Completed' && a.due_date < todayStr;
                const isDueSoon = a.status !== 'Completed' && !isOverdue && a.due_date <= new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
                return (
                  <div
                    key={a.id}
                    className={isOverdue ? 'assignment-overdue-blink' : isDueSoon ? 'assignment-urgent-blink' : ''}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      backgroundColor: isOverdue ? 'var(--danger-bg)' : 'var(--bg-surface)',
                      opacity: a.status === 'Completed' ? 0.7 : 1,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, textDecoration: a.status === 'Completed' ? 'line-through' : 'none' }}>
                        {a.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {a.subject_name || t('common.general')} &middot; {t(`type.${a.assignment_type}`)} &middot; {t('dash.duePrefix')} {a.due_date}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span className={`badge ${a.priority === 'Urgent' || isOverdue ? 'badge-danger' : a.priority === 'High' ? 'badge-warning' : 'badge-sky'}`}>
                        {isOverdue ? t('status.Overdue') : t(`priority.${a.priority}`)}
                      </span>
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
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
