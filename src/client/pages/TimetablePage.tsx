import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';

interface TimetableEntry {
  id: string;
  subject_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  location: string;
  lecturer: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function TimetablePage() {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [subjectName, setSubjectName] = useState('');
  const [day, setDay] = useState('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [warning, setWarning] = useState('');

  const load = async () => {
    const res = await apiFetch<{ entries: TimetableEntry[] }>('/api/timetable');
    setEntries(res.entries);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setWarning('');
    const res = await apiFetch<{ overlap_warning?: string | null }>('/api/timetable', {
      method: 'POST',
      body: JSON.stringify({
        subject_name: subjectName,
        day_of_week: day,
        start_time: startTime,
        end_time: endTime,
        location,
        lecturer,
      }),
    });
    if (res.overlap_warning) setWarning(res.overlap_warning);
    setSubjectName('');
    setLocation('');
    load();
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('tt.title')}</h1>
          <p className="page-subtitle">{t('tt.subtitle')}</p>
        </div>
      </div>

      {warning && <div className="alert alert-warning">{t('tt.overlapWarning')}: {warning}</div>}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">{t('tt.addClass')}</h2>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">{t('acad.subjectName')}</label>
              <input className="form-input" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} required placeholder="e.g. Algorithms" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('tt.dayOfWeek')}</label>
              <select className="form-select" value={day} onChange={(e) => setDay(e.target.value)}>
                {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
              </select>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('tt.startTime')}</label>
                <input type="time" className="form-input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('tt.endTime')}</label>
                <input type="time" className="form-input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('tt.location')}</label>
                <input className="form-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. DK1" />
              </div>
              <div className="form-group">
                <label className="form-label">{t('acad.lecturerOpt')}</label>
                <input className="form-input" value={lecturer} onChange={(e) => setLecturer(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary"><Plus size={16} /> {t('tt.addBtn')}</button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">{t('tt.weeklySchedule')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {DAYS.map((d) => {
              const dayClasses = entries.filter((e) => e.day_of_week === d);
              if (dayClasses.length === 0) return null;
              return (
                <div key={d}>
                  <div style={{ fontWeight: 700, color: 'var(--text-heading)', fontSize: '0.9rem', marginBottom: '0.35rem' }}>{t(`day.${d}`)}</div>
                  {dayClasses.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.6rem 0.75rem',
                        backgroundColor: 'var(--bg-subtle)',
                        borderRadius: 8,
                        marginBottom: '0.35rem',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{c.subject_name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {c.start_time} – {c.end_time} {c.location ? `· ${c.location}` : ''}
                        </div>
                      </div>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          await apiFetch(`/api/timetable/${c.id}`, { method: 'DELETE' });
                          load();
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
            {entries.length === 0 && <p style={{ color: 'var(--text-muted)' }}>{t('tt.noClasses')}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
