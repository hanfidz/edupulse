import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const timetable = new Hono<{ Bindings: Env; Variables: AppVariables }>();
timetable.use('*', requireAuth);

timetable.get('/', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    `SELECT * FROM timetable_entries WHERE user_id = ?
     ORDER BY CASE day_of_week
       WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
       WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 ELSE 7
     END, start_time ASC`
  )
    .bind(user.id)
    .all();

  return c.json({ entries: rows.results });
});

timetable.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    day_of_week?: string;
    start_time?: string;
    end_time?: string;
    location?: string;
    lecturer?: string;
    color?: string;
  }>();

  const subjectName = (body.subject_name ?? '').trim();
  const day = body.day_of_week ?? '';
  const start = body.start_time ?? '';
  const end = body.end_time ?? '';

  if (!subjectName || !day || !start || !end) {
    return c.json({ error: 'Subject, day, start time, and end time are required.' }, 400);
  }
  if (start >= end) {
    return c.json({ error: 'End time must be after start time.' }, 400);
  }

  // Check for overlapping schedules
  const overlap = await c.env.DB.prepare(
    `SELECT id, subject_name, start_time, end_time FROM timetable_entries
     WHERE user_id = ? AND day_of_week = ? AND NOT (end_time <= ? OR start_time >= ?)`
  )
    .bind(user.id, day, start, end)
    .first<{ id: string; subject_name: string; start_time: string; end_time: string }>();

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO timetable_entries (id, user_id, subject_id, subject_name, day_of_week, start_time, end_time, location, lecturer, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id || null,
      subjectName,
      day,
      start,
      end,
      (body.location ?? '').trim(),
      (body.lecturer ?? '').trim(),
      (body.color ?? '#567C8B').trim()
    )
    .run();

  return c.json({
    id,
    message: 'Class schedule added',
    overlap_warning: overlap
      ? `Overlaps with ${overlap.subject_name} (${overlap.start_time}–${overlap.end_time})`
      : null,
  }, 201);
});

timetable.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM timetable_entries WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Schedule not found.' }, 404);
  return c.json({ message: 'Schedule deleted' });
});

export default timetable;
