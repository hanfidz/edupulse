import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, X, Check, GraduationCap, MapPin, Hash, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ColorPicker, EmptyState } from '../components/ui';

interface ExamItem {
  id: string;
  subject_name: string;
  course_code: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  seat_number: string;
  notes: string;
  color: string;
}

function getDaysRemaining(examDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(examDate + 'T00:00:00');
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function ExamsPage() {
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [examDate, setExamDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [venue, setVenue] = useState('');
  const [seatNumber, setSeatNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState('#567C8B');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const load = async () => {
    const res = await apiFetch<{ exams: ExamItem[] }>('/api/exams');
    setExams(res.exams);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setSubjectName('');
    setCourseCode('');
    setExamDate('');
    setStartTime('09:00');
    setEndTime('11:00');
    setVenue('');
    setSeatNumber('');
    setNotes('');
    setColor('#567C8B');
  };

  const startEdit = (e: ExamItem) => {
    setEditingId(e.id);
    setSubjectName(e.subject_name);
    setCourseCode(e.course_code || '');
    setExamDate(e.exam_date);
    setStartTime(e.start_time);
    setEndTime(e.end_time);
    setVenue(e.venue || '');
    setSeatNumber(e.seat_number || '');
    setNotes(e.notes || '');
    setColor(e.color || '#567C8B');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        subject_name: subjectName,
        course_code: courseCode,
        exam_date: examDate,
        start_time: startTime,
        end_time: endTime,
        venue,
        seat_number: seatNumber,
        notes,
        color,
      };
      if (editingId) {
        await apiFetch(`/api/exams/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setSuccessMsg('Examination updated.');
      } else {
        await apiFetch('/api/exams', { method: 'POST', body: JSON.stringify(payload) });
        setSuccessMsg('Examination added to your timetable.');
      }
      resetForm();
      load();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const upcomingExams = exams.filter((e) => getDaysRemaining(e.exam_date) >= 0);
  const nextExam = upcomingExams[0] || null;
  const approachingCount = upcomingExams.filter((e) => getDaysRemaining(e.exam_date) <= 7).length;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">Examination Timetable</h1>
          <p className="page-subtitle">Track exam dates, venues, seat numbers, and live countdowns.</p>
        </div>
      </div>

      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {/* Summary Cards */}
      <div className="grid grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="card" style={{ backgroundColor: 'var(--sky-light)', borderColor: 'var(--sky)' }}>
          <div className="stat-label" style={{ color: 'var(--text-heading)', fontWeight: 600 }}>Next Examination</div>
          {nextExam ? (
            <>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                {nextExam.subject_name}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-link)', fontWeight: 600 }}>
                {getDaysRemaining(nextExam.exam_date) === 0
                  ? 'Exam is TODAY!'
                  : `${getDaysRemaining(nextExam.exam_date)} days remaining`}
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No upcoming exams</div>
          )}
        </div>
        <div className="card">
          <div className="stat-label">Upcoming Exams</div>
          <div className="stat-value">{upcomingExams.length}</div>
        </div>
        <div className="card">
          <div className="stat-label">Within 7 Days</div>
          <div className="stat-value" style={{ color: approachingCount > 0 ? 'var(--warning)' : 'var(--text-heading)' }}>
            {approachingCount}
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">
            <span>{editingId ? 'Edit Examination' : 'Add Examination'}</span>
            {editingId && (
              <button className="btn btn-outline btn-sm" onClick={resetForm}>
                <X size={14} /> Cancel
              </button>
            )}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input className="form-input" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} required placeholder="e.g. Database Systems" />
              </div>
              <div className="form-group">
                <label className="form-label">Course Code</label>
                <input className="form-input" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g. CSC3104" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Examination Date</label>
              <input type="date" className="form-input" value={examDate} onChange={(e) => setExamDate(e.target.value)} required />
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input type="time" className="form-input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input type="time" className="form-input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Venue / Hall</label>
                <input className="form-input" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="e.g. Dewan Tuanku Canselor" />
              </div>
              <div className="form-group">
                <label className="form-label">Seat Number (Optional)</label>
                <input className="form-input" value={seatNumber} onChange={(e) => setSeatNumber(e.target.value)} placeholder="e.g. B-14" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes (Optional)</label>
              <textarea className="form-textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Bring student ID, non-programmable calculator" />
            </div>
            <div className="form-group">
              <label className="form-label">Colour</label>
              <ColorPicker value={color} onChange={setColor} />
            </div>
            <button type="submit" className="btn btn-primary">
              {editingId ? <><Check size={16} /> Update Exam</> : <><Plus size={16} /> Add Exam</>}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">All Examinations ({exams.length})</h2>
          {exams.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No examinations added"
              description="Add your upcoming exams to track venues, seats, and live countdowns."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {exams.map((ex) => {
                const daysLeft = getDaysRemaining(ex.exam_date);
                const isPast = daysLeft < 0;
                const isCritical = daysLeft >= 0 && daysLeft <= 3;
                const isApproaching = daysLeft > 3 && daysLeft <= 7;
                return (
                  <div
                    key={ex.id}
                    className={isCritical ? 'assignment-urgent-blink' : ''}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      borderLeft: `5px solid ${ex.color || '#567C8B'}`,
                      backgroundColor: 'var(--bg-surface)',
                      opacity: isPast ? 0.65 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span>{ex.subject_name}</span>
                          {ex.course_code && <span className="badge badge-sky">{ex.course_code}</span>}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={13} /> {ex.exam_date} &middot; {ex.start_time}–{ex.end_time}
                          </span>
                          {ex.venue && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <MapPin size={13} /> {ex.venue}
                            </span>
                          )}
                          {ex.seat_number && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Hash size={13} /> Seat {ex.seat_number}
                            </span>
                          )}
                        </div>
                        {ex.notes && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>{ex.notes}</div>}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className={`badge ${isPast ? 'badge-sky' : isCritical ? 'badge-danger' : isApproaching ? 'badge-warning' : 'badge-success'}`}>
                          {isPast ? 'Completed' : daysLeft === 0 ? 'Today!' : daysLeft === 1 ? '1 day left' : `${daysLeft} days left`}
                        </span>
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(ex)} aria-label="Edit exam">
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiFetch(`/api/exams/${ex.id}`, { method: 'DELETE' });
                            load();
                          }}
                          aria-label="Delete exam"
                        >
                          <Trash2 size={14} />
                        </button>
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
