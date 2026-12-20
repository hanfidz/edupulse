import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  Bell,
  Clock,
  Calendar as CalendarIcon,
  Check,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { ColorPicker } from '../components/ui';

interface TimetableEntry {
  id: string;
  subject_name: string;
  course_code?: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  location: string;
  lecturer: string;
  color?: string;
  reminder_minutes?: number;
}

interface DraftEntry {
  subject_name: string;
  course_code: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  location: string;
  lecturer: string;
  color: string;
  reminder_minutes: number;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PALETTE = ['#567C8B', '#8B7EC8', '#3EB489', '#E68A5C', '#4DA8DA', '#E07A8B', '#E5A93C'];
const REMINDER_OPTIONS = [0, 5, 10, 15, 30];

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatCountdown(minsUntil: number): string {
  if (minsUntil <= 0) return 'Starting now';
  const d = Math.floor(minsUntil / 1440);
  const h = Math.floor((minsUntil % 1440) / 60);
  const m = minsUntil % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function TimetablePage() {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>('weekly');
  const todayName = useMemo(() => new Date().toLocaleDateString('en-US', { weekday: 'long' }), []);
  const [selectedDay, setSelectedDay] = useState(DAYS.includes(todayName) ? todayName : 'Monday');

  // Form state (used for both Add & Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [day, setDay] = useState(DAYS.includes(todayName) ? todayName : 'Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [color, setColor] = useState('#567C8B');
  const [reminderMinutes, setReminderMinutes] = useState(15);

  // Feedback
  const [warning, setWarning] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Upload / Extract modal state
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractNote, setExtractNote] = useState('');
  const [draftEntries, setDraftEntries] = useState<DraftEntry[]>([]);

  // Reminders & live clock
  const [now, setNow] = useState(() => new Date());
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [inAppAlert, setInAppAlert] = useState<string>('');

  const load = async () => {
    const res = await apiFetch<{ entries: TimetableEntry[] }>('/api/timetable');
    setEntries(res.entries);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  // Tick every 30s for live countdown & in-app/browser class reminders while tab is open
  useEffect(() => {
    const interval = setInterval(() => {
      const current = new Date();
      setNow(current);
      const curDay = current.toLocaleDateString('en-US', { weekday: 'long' });
      const curMins = current.getHours() * 60 + current.getMinutes();

      for (const e of entries) {
        const rem = e.reminder_minutes ?? 15;
        if (rem <= 0 || e.day_of_week !== curDay) continue;
        const diff = timeToMinutes(e.start_time) - curMins;
        if (diff === rem) {
          const alertKey = `ep_cls_${e.id}_${current.toISOString().slice(0, 10)}`;
          if (!sessionStorage.getItem(alertKey)) {
            sessionStorage.setItem(alertKey, '1');
            const msg = `${e.subject_name} starts in ${rem} min (${e.start_time}${e.location ? ` · ${e.location}` : ''})`;
            setInAppAlert(msg);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification('EduPulse Class Reminder', { body: msg });
            }
          }
        }
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [entries]);

  const requestNotifPermission = async () => {
    if (typeof Notification === 'undefined') {
      setNotifPerm('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  // Compute next upcoming class across the week
  const nextClass = useMemo(() => {
    if (entries.length === 0) return null;
    const todayIdx = DAYS.indexOf(now.toLocaleDateString('en-US', { weekday: 'long' }));
    const curMins = now.getHours() * 60 + now.getMinutes();

    let best: { entry: TimetableEntry; minsUntil: number } | null = null;
    for (const e of entries) {
      const dIdx = DAYS.indexOf(e.day_of_week);
      if (dIdx === -1) continue;
      let dayOffset = dIdx - todayIdx;
      const startMins = timeToMinutes(e.start_time);
      if (dayOffset < 0 || (dayOffset === 0 && startMins <= curMins)) {
        dayOffset += 7;
      }
      const minsUntil = dayOffset * 1440 + (startMins - curMins);
      if (!best || minsUntil < best.minsUntil) {
        best = { entry: e, minsUntil };
      }
    }
    return best;
  }, [entries, now]);

  const resetForm = () => {
    setEditingId(null);
    setSubjectName('');
    setCourseCode('');
    setLocation('');
    setLecturer('');
    setStartTime('09:00');
    setEndTime('10:00');
    setColor(PALETTE[entries.length % PALETTE.length]);
    setReminderMinutes(15);
  };

  const startEdit = (e: TimetableEntry) => {
    setEditingId(e.id);
    setSubjectName(e.subject_name);
    setCourseCode(e.course_code || '');
    setDay(e.day_of_week);
    setStartTime(e.start_time);
    setEndTime(e.end_time);
    setLocation(e.location || '');
    setLecturer(e.lecturer || '');
    setColor(e.color || '#567C8B');
    setReminderMinutes(e.reminder_minutes ?? 15);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWarning('');
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const payload = {
        subject_name: subjectName,
        course_code: courseCode,
        day_of_week: day,
        start_time: startTime,
        end_time: endTime,
        location,
        lecturer,
        color,
        reminder_minutes: reminderMinutes,
      };
      const res = editingId
        ? await apiFetch<{ overlap_warning?: string | null }>(`/api/timetable/${editingId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ overlap_warning?: string | null }>('/api/timetable', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.overlap_warning) setWarning(res.overlap_warning);
      setSuccessMsg(editingId ? 'Class updated.' : 'Class added.');
      resetForm();
      load();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setExtracting(true);
    setExtractNote('');
    try {
      const form = new FormData();
      if (importFile) form.append('file', importFile);
      if (importText.trim()) form.append('text', importText);

      const res = await fetch('/api/timetable/extract', {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      const data = (await res.json()) as {
        entries?: Array<Omit<DraftEntry, 'color' | 'reminder_minutes'>>;
        note?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Extraction failed');

      const mapped = (data.entries || []).map((row, idx) => ({
        ...row,
        color: PALETTE[idx % PALETTE.length],
        reminder_minutes: 15,
      }));
      setDraftEntries(mapped);
      setExtractNote(data.note || (mapped.length > 0 ? `Extracted ${mapped.length} class entries. Review and confirm below.` : ''));
    } catch (err) {
      setExtractNote((err as Error).message);
    } finally {
      setExtracting(false);
    }
  };

  const saveDraftEntries = async () => {
    if (draftEntries.length === 0) return;
    setErrorMsg('');
    try {
      const res = await apiFetch<{ imported: number }>('/api/timetable/bulk', {
        method: 'POST',
        body: JSON.stringify({ entries: draftEntries }),
      });
      setSuccessMsg(`Imported ${res.imported} classes into your timetable.`);
      setDraftEntries([]);
      setImportText('');
      setImportFile(null);
      setShowImport(false);
      load();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const visibleDays = viewMode === 'daily' ? [selectedDay] : DAYS;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('tt.title')}</h1>
          <p className="page-subtitle">{t('tt.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${viewMode === 'weekly' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('weekly')}
          >
            <CalendarIcon size={15} /> Weekly
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'daily' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('daily')}
          >
            <Clock size={15} /> Daily
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowImport(!showImport)}>
            <Upload size={15} /> Import Timetable
          </button>
        </div>
      </div>

      {inAppAlert && (
        <div className="alert alert-warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span><Bell size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />{inAppAlert}</span>
          <button className="btn btn-outline btn-sm" onClick={() => setInAppAlert('')}><X size={14} /></button>
        </div>
      )}
      {warning && <div className="alert alert-warning">{t('tt.overlapWarning')}: {warning}</div>}
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {/* Next Upcoming Class + Browser Notification Status */}
      <div className="grid grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card" style={{ backgroundColor: 'var(--sky-light)', borderColor: 'var(--sky)' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-heading)', fontWeight: 600 }}>
            <Clock size={15} color="var(--text-link)" /> Next Upcoming Class
          </div>
          {nextClass ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                  {nextClass.entry.subject_name}
                  {nextClass.entry.course_code ? ` (${nextClass.entry.course_code})` : ''}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {t(`day.${nextClass.entry.day_of_week}`)} &middot; {nextClass.entry.start_time} – {nextClass.entry.end_time}
                  {nextClass.entry.location ? ` · ${nextClass.entry.location}` : ''}
                </div>
              </div>
              <span className="badge badge-sky" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
                Starts in {formatCountdown(nextClass.minsUntil)}
              </span>
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Add classes to see your live countdown.</div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-heading)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Bell size={16} color="var(--teal)" /> Class Reminders
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
              In-app &amp; browser alerts fire while EduPulse is open in your browser.
              {notifPerm === 'granted' && ' Browser notifications are enabled.'}
              {notifPerm === 'denied' && ' Browser notifications are blocked in browser settings.'}
              {notifPerm === 'unsupported' && ' Browser notifications are not supported on this device.'}
            </div>
          </div>
          {notifPerm === 'default' && (
            <button className="btn btn-secondary btn-sm" onClick={requestNotifPermission}>
              Enable Browser Alerts
            </button>
          )}
        </div>
      </div>

      {/* Upload / Extract Review Panel */}
      {showImport && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-title">
            <span>Upload or Paste Timetable</span>
            <button className="btn btn-outline btn-sm" onClick={() => setShowImport(false)}><X size={14} /></button>
          </div>
          <form onSubmit={handleExtract}>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Timetable File (Image, PDF, CSV, or TXT)</label>
                <input
                  type="file"
                  accept="image/*,.pdf,.csv,.txt"
                  className="form-input"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Or Paste Schedule Text / CSV</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Data Structures, CSC2103, Monday, 09:00, 10:30, DK1, Dr. Ali"
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={extracting}>
                <Upload size={15} /> {extracting ? 'Extracting...' : 'Extract Timetable'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setDraftEntries((prev) => [
                    ...prev,
                    {
                      subject_name: '',
                      course_code: '',
                      day_of_week: 'Monday',
                      start_time: '09:00',
                      end_time: '10:00',
                      location: '',
                      lecturer: '',
                      color: PALETTE[prev.length % PALETTE.length],
                      reminder_minutes: 15,
                    },
                  ])
                }
              >
                <Plus size={15} /> Add Blank Row
              </button>
            </div>
          </form>

          {extractNote && <div className="alert alert-warning" style={{ marginTop: '0.9rem' }}>{extractNote}</div>}

          {draftEntries.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-heading)' }}>
                Review &amp; Confirm Extracted Classes ({draftEntries.length})
              </h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Code</th>
                      <th>Day</th>
                      <th>Start</th>
                      <th>End</th>
                      <th>Room</th>
                      <th>Lecturer</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {draftEntries.map((row, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                            className="form-input"
                            value={row.subject_name}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, subject_name: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            style={{ width: 95 }}
                            value={row.course_code}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, course_code: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <select
                            className="form-select"
                            value={row.day_of_week}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, day_of_week: e.target.value };
                              setDraftEntries(copy);
                            }}
                          >
                            {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
                          </select>
                        </td>
                        <td>
                          <input
                            type="time"
                            className="form-input"
                            value={row.start_time}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, start_time: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="time"
                            className="form-input"
                            value={row.end_time}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, end_time: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            style={{ width: 90 }}
                            value={row.location}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, location: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            style={{ width: 110 }}
                            value={row.lecturer}
                            onChange={(e) => {
                              const copy = [...draftEntries];
                              copy[idx] = { ...row, lecturer: e.target.value };
                              setDraftEntries(copy);
                            }}
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => setDraftEntries(draftEntries.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button className="btn btn-outline btn-sm" onClick={() => setDraftEntries([])}>Clear</button>
                <button className="btn btn-primary btn-sm" onClick={saveDraftEntries}>
                  <Check size={15} /> Confirm &amp; Save All
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content: Add/Edit Form + Schedule View */}
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">
            <span>{editingId ? 'Edit Class Schedule' : t('tt.addClass')}</span>
            {editingId && (
              <button className="btn btn-outline btn-sm" onClick={resetForm}>
                <X size={14} /> {t('common.cancel')}
              </button>
            )}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('acad.subjectName')}</label>
                <input className="form-input" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} required placeholder="e.g. Algorithms" />
              </div>
              <div className="form-group">
                <label className="form-label">{t('acad.subjectCode')}</label>
                <input className="form-input" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g. CSC2103" />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">{t('tt.dayOfWeek')}</label>
                <select className="form-select" value={day} onChange={(e) => setDay(e.target.value)}>
                  {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reminder Before Class</label>
                <select className="form-select" value={reminderMinutes} onChange={(e) => setReminderMinutes(Number(e.target.value))}>
                  {REMINDER_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m === 0 ? 'No reminder' : `${m} minutes before`}</option>
                  ))}
                </select>
              </div>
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
            <div className="form-group">
              <label className="form-label">Subject Colour</label>
              <ColorPicker value={color} onChange={setColor} />
            </div>
            <button type="submit" className="btn btn-primary">
              {editingId ? <><Check size={16} /> Update Class</> : <><Plus size={16} /> {t('tt.addBtn')}</>}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-title">
            <span>{viewMode === 'daily' ? `${t(`day.${selectedDay}`)}` : t('tt.weeklySchedule')}</span>
            {viewMode === 'daily' && (
              <select className="form-select" style={{ width: 'auto' }} value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)}>
                {DAYS.map((d) => <option key={d} value={d}>{t(`day.${d}`)}</option>)}
              </select>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {visibleDays.map((d) => {
              const dayClasses = entries.filter((e) => e.day_of_week === d);
              const isToday = d === todayName;
              if (viewMode === 'weekly' && dayClasses.length === 0 && !isToday) return null;
              return (
                <div
                  key={d}
                  style={{
                    padding: isToday ? '0.65rem' : 0,
                    borderRadius: 10,
                    border: isToday ? '1.5px solid var(--teal)' : 'none',
                    backgroundColor: isToday ? 'rgba(86, 124, 139, 0.06)' : 'transparent',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--text-heading)', fontSize: '0.9rem', marginBottom: '0.4rem' }}>
                    <span>{t(`day.${d}`)}</span>
                    {isToday && <span className="badge badge-sky">Today</span>}
                  </div>
                  {dayClasses.length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{t('tt.noClasses')}</div>
                  ) : (
                    dayClasses.map((c) => {
                      const isNext = nextClass?.entry.id === c.id;
                      const accent = c.color || '#567C8B';
                      return (
                        <div
                          key={c.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.65rem 0.8rem',
                            backgroundColor: 'var(--bg-surface)',
                            borderRadius: 9,
                            border: '1px solid var(--border)',
                            borderLeft: `5px solid ${accent}`,
                            marginBottom: '0.4rem',
                            gap: '0.5rem',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <span>{c.subject_name}</span>
                              {c.course_code && <span className="badge badge-sky" style={{ fontSize: '0.7rem' }}>{c.course_code}</span>}
                              {isNext && <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>Next</span>}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {c.start_time} – {c.end_time}
                              {c.location ? ` · ${c.location}` : ''}
                              {c.lecturer ? ` · ${c.lecturer}` : ''}
                              {(c.reminder_minutes ?? 0) > 0 ? ` · ${c.reminder_minutes}m alert` : ''}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                            <button className="btn btn-outline btn-sm" onClick={() => startEdit(c)} aria-label="Edit class">
                              <Pencil size={14} />
                            </button>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={async () => {
                                await apiFetch(`/api/timetable/${c.id}`, { method: 'DELETE' });
                                load();
                              }}
                              aria-label="Delete class"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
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
