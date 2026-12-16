import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Subject {
  id: string;
  name: string;
}

interface AttendanceRecord {
  id: string;
  subject_name: string;
  attendance_date: string;
  status: string;
}

interface AttendanceSummary {
  subject_id: string;
  subject_name: string;
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  percentage: number;
}

export function AttendancePage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('Present');

  const load = async () => {
    const [sRes, rRes, sumRes] = await Promise.all([
      apiFetch<{ subjects: Subject[] }>('/api/academic/subjects'),
      apiFetch<{ records: AttendanceRecord[] }>('/api/attendance'),
      apiFetch<{ summary: AttendanceSummary[] }>('/api/attendance/summary'),
    ]);
    setSubjects(sRes.subjects);
    setRecords(rRes.records);
    setSummary(sumRes.summary);
    if (sRes.subjects.length > 0 && !subjectId) setSubjectId(sRes.subjects[0].id);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/attendance', {
      method: 'POST',
      body: JSON.stringify({ subject_id: subjectId, attendance_date: date, status }),
    });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Tracker</h1>
          <p className="page-subtitle">
            Excused absences are excluded from the denominator; Late counts as attended.
          </p>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginBottom: '1.5rem' }}>
        {summary.map((s) => (
          <div key={s.subject_id} className="card">
            <div className="stat-label">{s.subject_name}</div>
            <div className="stat-value">{s.percentage}%</div>
            <div className="progress-track" style={{ margin: '0.5rem 0' }}>
              <div className="progress-fill" style={{ width: `${s.percentage}%` }} />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Present: {s.present} &middot; Late: {s.late} &middot; Absent: {s.absent} &middot; Excused: {s.excused}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Record Attendance</h2>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="form-select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option>Present</option>
                  <option>Late</option>
                  <option>Absent</option>
                  <option>Excused</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={subjects.length === 0}>
              <Plus size={16} /> Record Attendance
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Attendance History</h2>
          {records.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No attendance records yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td>{r.attendance_date}</td>
                      <td>{r.subject_name}</td>
                      <td>
                        <span className={`badge ${r.status === 'Present' ? 'badge-success' : r.status === 'Absent' ? 'badge-danger' : 'badge-warning'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await apiFetch(`/api/attendance/${r.id}`, { method: 'DELETE' });
                            load();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
