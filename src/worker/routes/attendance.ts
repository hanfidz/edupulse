import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const attendance = new Hono<{ Bindings: Env; Variables: AppVariables }>();
attendance.use('*', requireAuth);

// Attendance percentage: (Present + Late) / (Total - Excused) * 100
// Excused absences are excluded from the denominator so they do not penalize the student.
attendance.get('/', async (c) => {
  const user = c.get('user');
  const subjectId = c.req.query('subject_id');

  let query = `SELECT a.*, s.name as subject_name, s.code as subject_code
               FROM attendance_records a
               JOIN subjects s ON s.id = a.subject_id
               WHERE a.user_id = ?`;
  const params: string[] = [user.id];

  if (subjectId) {
    query += ' AND a.subject_id = ?';
    params.push(subjectId);
  }
  query += ' ORDER BY a.attendance_date DESC, a.created_at DESC';

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ records: rows.results });
});

attendance.get('/summary', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    `SELECT s.id as subject_id, s.name as subject_name, s.code as subject_code,
            COUNT(a.id) as total,
            SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present,
            SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) as late,
            SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as absent,
            SUM(CASE WHEN a.status = 'Excused' THEN 1 ELSE 0 END) as excused
     FROM subjects s
     LEFT JOIN attendance_records a ON a.subject_id = s.id AND a.user_id = s.user_id
     WHERE s.user_id = ?
     GROUP BY s.id`
  )
    .bind(user.id)
    .all<{
      subject_id: string;
      subject_name: string;
      subject_code: string;
      total: number;
      present: number;
      late: number;
      absent: number;
      excused: number;
    }>();

  const summary = rows.results.map((r) => {
    const countable = (r.total ?? 0) - (r.excused ?? 0);
    const attended = (r.present ?? 0) + (r.late ?? 0);
    const percentage = countable > 0 ? Math.round((attended / countable) * 1000) / 10 : 100;
    return { ...r, percentage };
  });

  return c.json({ summary });
});

attendance.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string;
    attendance_date?: string;
    status?: string;
    notes?: string;
  }>();

  if (!body.subject_id || !body.attendance_date || !body.status) {
    return c.json({ error: 'Subject, date, and status are required.' }, 400);
  }
  if (!['Present', 'Absent', 'Late', 'Excused'].includes(body.status)) {
    return c.json({ error: 'Invalid attendance status.' }, 400);
  }

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO attendance_records (id, user_id, subject_id, attendance_date, status, notes)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, body.subject_id, body.attendance_date, body.status, (body.notes ?? '').trim())
    .run();

  return c.json({ id, message: 'Attendance recorded' }, 201);
});

attendance.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM attendance_records WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Record not found.' }, 404);
  return c.json({ message: 'Attendance record deleted' });
});

export default attendance;
