import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Semester {
  id: string;
  name: string;
  academic_year: string;
  is_current: number;
}

interface Subject {
  id: string;
  semester_id: string | null;
  semester_name?: string;
  code: string;
  name: string;
  lecturer: string;
  credit_hours: number;
}

interface AcademicRecord {
  id: string;
  subject_id: string;
  subject_name: string;
  assessment_name: string;
  assessment_type: string;
  marks_obtained: number;
  max_marks: number;
  percentage: number;
  grade: string;
  remarks: string;
}

export function AcademicsPage() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [records, setRecords] = useState<AcademicRecord[]>([]);
  const [tab, setTab] = useState<'subjects' | 'semesters' | 'records'>('subjects');

  // Forms
  const [semName, setSemName] = useState('');
  const [semYear, setSemYear] = useState('2026/2027');
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subLecturer, setSubLecturer] = useState('');
  const [subCredits, setSubCredits] = useState('3');
  const [subSemId, setSubSemId] = useState('');

  const [recSubjectId, setRecSubjectId] = useState('');
  const [recName, setRecName] = useState('');
  const [recType, setRecType] = useState('Assignment');
  const [recMarks, setRecMarks] = useState('');
  const [recMax, setRecMax] = useState('100');
  const [recGrade, setRecGrade] = useState('');

  const loadAll = async () => {
    const [s1, s2, s3] = await Promise.all([
      apiFetch<{ semesters: Semester[] }>('/api/academic/semesters'),
      apiFetch<{ subjects: Subject[] }>('/api/academic/subjects'),
      apiFetch<{ records: AcademicRecord[] }>('/api/academic/records'),
    ]);
    setSemesters(s1.semesters);
    setSubjects(s2.subjects);
    setRecords(s3.records);
    if (s1.semesters.length > 0 && !subSemId) setSubSemId(s1.semesters[0].id);
    if (s2.subjects.length > 0 && !recSubjectId) setRecSubjectId(s2.subjects[0].id);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const addSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/academic/semesters', {
      method: 'POST',
      body: JSON.stringify({ name: semName, academic_year: semYear, is_current: semesters.length === 0 }),
    });
    setSemName('');
    loadAll();
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/academic/subjects', {
      method: 'POST',
      body: JSON.stringify({
        semester_id: subSemId || null,
        code: subCode,
        name: subName,
        lecturer: subLecturer,
        credit_hours: Number(subCredits),
      }),
    });
    setSubName('');
    setSubCode('');
    setSubLecturer('');
    loadAll();
  };

  const addRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/academic/records', {
      method: 'POST',
      body: JSON.stringify({
        subject_id: recSubjectId,
        assessment_name: recName,
        assessment_type: recType,
        marks_obtained: Number(recMarks),
        max_marks: Number(recMax),
        grade: recGrade,
      }),
    });
    setRecName('');
    setRecMarks('');
    setRecGrade('');
    loadAll();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Academic Tracker</h1>
          <p className="page-subtitle">Organize semesters, subjects, and assessment records.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className={`btn btn-sm ${tab === 'subjects' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('subjects')}>
            Subjects ({subjects.length})
          </button>
          <button className={`btn btn-sm ${tab === 'records' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('records')}>
            Grades &amp; Marks ({records.length})
          </button>
          <button className={`btn btn-sm ${tab === 'semesters' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('semesters')}>
            Semesters ({semesters.length})
          </button>
        </div>
      </div>

      {tab === 'subjects' && (
        <div className="grid grid-2">
          <div className="card">
            <h2 className="card-title">Add Subject</h2>
            <form onSubmit={addSubject}>
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input className="form-input" value={subName} onChange={(e) => setSubName(e.target.value)} required placeholder="e.g. Data Structures" />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Subject Code</label>
                  <input className="form-input" value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="e.g. CSC2103" />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Hours</label>
                  <input type="number" className="form-input" value={subCredits} onChange={(e) => setSubCredits(e.target.value)} min={1} max={12} />
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <select className="form-select" value={subSemId} onChange={(e) => setSubSemId(e.target.value)}>
                    <option value="">None</option>
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Lecturer (Optional)</label>
                  <input className="form-input" value={subLecturer} onChange={(e) => setSubLecturer(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary"><Plus size={16} /> Add Subject</button>
            </form>
          </div>

          <div className="card">
            <h2 className="card-title">Your Subjects</h2>
            {subjects.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No subjects added yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Semester</th>
                      <th>Credits</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.name}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {s.code} {s.lecturer ? `· ${s.lecturer}` : ''}
                          </div>
                        </td>
                        <td>{s.semester_name || '—'}</td>
                        <td>{s.credit_hours}</td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              await apiFetch(`/api/academic/subjects/${s.id}`, { method: 'DELETE' });
                              loadAll();
                            }}
                            aria-label="Delete subject"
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
      )}

      {tab === 'records' && (
        <div className="grid grid-2">
          <div className="card">
            <h2 className="card-title">Record Assessment Marks</h2>
            <form onSubmit={addRecord}>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <select className="form-select" value={recSubjectId} onChange={(e) => setRecSubjectId(e.target.value)} required>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Assessment Name</label>
                  <input className="form-input" value={recName} onChange={(e) => setRecName(e.target.value)} required placeholder="e.g. Midterm Exam" />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={recType} onChange={(e) => setRecType(e.target.value)}>
                    <option>Assignment</option>
                    <option>Quiz</option>
                    <option>Test</option>
                    <option>Project</option>
                    <option>Final Exam</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">Marks Obtained</label>
                  <input type="number" step="0.1" className="form-input" value={recMarks} onChange={(e) => setRecMarks(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Marks</label>
                  <input type="number" step="0.1" className="form-input" value={recMax} onChange={(e) => setRecMax(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade (Optional)</label>
                  <input className="form-input" value={recGrade} onChange={(e) => setRecGrade(e.target.value)} placeholder="e.g. A-" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={subjects.length === 0}>
                <Plus size={16} /> Save Record
              </button>
            </form>
          </div>

          <div className="card">
            <h2 className="card-title">Academic Records</h2>
            {records.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No assessment records yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Grade</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.assessment_name}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.assessment_type}</div>
                        </td>
                        <td>{r.subject_name}</td>
                        <td>{r.marks_obtained}/{r.max_marks} ({r.percentage}%)</td>
                        <td>{r.grade || '—'}</td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              await apiFetch(`/api/academic/records/${r.id}`, { method: 'DELETE' });
                              loadAll();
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
      )}

      {tab === 'semesters' && (
        <div className="grid grid-2">
          <div className="card">
            <h2 className="card-title">Add Semester</h2>
            <form onSubmit={addSemester}>
              <div className="form-group">
                <label className="form-label">Semester Name</label>
                <input className="form-input" value={semName} onChange={(e) => setSemName(e.target.value)} required placeholder="e.g. Semester 2" />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year</label>
                <input className="form-input" value={semYear} onChange={(e) => setSemYear(e.target.value)} placeholder="e.g. 2026/2027" />
              </div>
              <button type="submit" className="btn btn-primary"><Plus size={16} /> Add Semester</button>
            </form>
          </div>

          <div className="card">
            <h2 className="card-title">Semesters</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {semesters.map((s) => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem', background: 'var(--beige)', borderRadius: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.academic_year || 'No year set'}</div>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await apiFetch(`/api/academic/semesters/${s.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
