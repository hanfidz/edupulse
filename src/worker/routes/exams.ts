import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const exams = new Hono<{ Bindings: Env; Variables: AppVariables }>();
exams.use('*', requireAuth);

exams.get('/', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    `SELECT * FROM exams WHERE user_id = ? ORDER BY exam_date ASC, start_time ASC`
  )
    .bind(user.id)
    .all();

  return c.json({ exams: rows.results });
});

exams.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    course_code?: string;
    exam_date?: string;
    start_time?: string;
    end_time?: string;
    venue?: string;
    seat_number?: string;
    notes?: string;
    color?: string;
  }>();

  const subjectName = (body.subject_name ?? '').trim();
  const examDate = (body.exam_date ?? '').trim();
  const startTime = (body.start_time ?? '').trim();
  const endTime = (body.end_time ?? '').trim();

  if (!subjectName || !examDate || !startTime || !endTime) {
    return c.json({ error: 'Subject name, exam date, start time, and end time are required.' }, 400);
  }
  if (startTime >= endTime) {
    return c.json({ error: 'End time must be after start time.' }, 400);
  }

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO exams (id, user_id, subject_id, subject_name, course_code, exam_date, start_time, end_time, venue, seat_number, notes, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id || null,
      subjectName,
      (body.course_code ?? '').trim(),
      examDate,
      startTime,
      endTime,
      (body.venue ?? '').trim(),
      (body.seat_number ?? '').trim(),
      (body.notes ?? '').trim(),
      (body.color ?? '#567C8B').trim()
    )
    .run();

  return c.json({ id, message: 'Examination added' }, 201);
});

exams.put('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    course_code?: string;
    exam_date?: string;
    start_time?: string;
    end_time?: string;
    venue?: string;
    seat_number?: string;
    notes?: string;
    color?: string;
  }>();

  const subjectName = (body.subject_name ?? '').trim();
  const examDate = (body.exam_date ?? '').trim();
  const startTime = (body.start_time ?? '').trim();
  const endTime = (body.end_time ?? '').trim();

  if (!subjectName || !examDate || !startTime || !endTime) {
    return c.json({ error: 'Subject name, exam date, start time, and end time are required.' }, 400);
  }
  if (startTime >= endTime) {
    return c.json({ error: 'End time must be after start time.' }, 400);
  }

  const res = await c.env.DB.prepare(
    `UPDATE exams
     SET subject_id = ?, subject_name = ?, course_code = ?, exam_date = ?, start_time = ?,
         end_time = ?, venue = ?, seat_number = ?, notes = ?, color = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.subject_id || null,
      subjectName,
      (body.course_code ?? '').trim(),
      examDate,
      startTime,
      endTime,
      (body.venue ?? '').trim(),
      (body.seat_number ?? '').trim(),
      (body.notes ?? '').trim(),
      (body.color ?? '#567C8B').trim(),
      id,
      user.id
    )
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Examination not found.' }, 404);
  return c.json({ message: 'Examination updated' });
});

exams.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM exams WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Examination not found.' }, 404);
  return c.json({ message: 'Examination deleted' });
});

export default exams;
