import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const academic = new Hono<{ Bindings: Env; Variables: AppVariables }>();
academic.use('*', requireAuth);

// --- Semesters ---
academic.get('/semesters', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    'SELECT * FROM semesters WHERE user_id = ? ORDER BY is_current DESC, created_at DESC'
  )
    .bind(user.id)
    .all();
  return c.json({ semesters: rows.results });
});

academic.post('/semesters', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    name?: string;
    academic_year?: string;
    start_date?: string;
    end_date?: string;
    is_current?: boolean;
  }>();

  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Semester name is required.' }, 400);

  const id = generateId();
  if (body.is_current) {
    await c.env.DB.prepare('UPDATE semesters SET is_current = 0 WHERE user_id = ?').bind(user.id).run();
  }

  await c.env.DB.prepare(
    `INSERT INTO semesters (id, user_id, name, academic_year, start_date, end_date, is_current)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      name,
      (body.academic_year ?? '').trim(),
      (body.start_date ?? '').trim(),
      (body.end_date ?? '').trim(),
      body.is_current ? 1 : 0
    )
    .run();

  return c.json({ id, message: 'Semester created' }, 201);
});

academic.put('/semesters/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{
    name?: string;
    academic_year?: string;
    start_date?: string;
    end_date?: string;
    is_current?: boolean;
  }>();

  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Semester name is required.' }, 400);

  if (body.is_current) {
    await c.env.DB.prepare('UPDATE semesters SET is_current = 0 WHERE user_id = ?').bind(user.id).run();
  }

  const res = await c.env.DB.prepare(
    `UPDATE semesters
     SET name = ?, academic_year = ?, start_date = ?, end_date = ?, is_current = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      name,
      (body.academic_year ?? '').trim(),
      (body.start_date ?? '').trim(),
      (body.end_date ?? '').trim(),
      body.is_current ? 1 : 0,
      id,
      user.id
    )
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Semester not found.' }, 404);
  return c.json({ message: 'Semester updated' });
});

academic.delete('/semesters/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM semesters WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Semester not found.' }, 404);
  return c.json({ message: 'Semester deleted' });
});

// --- Subjects ---
academic.get('/subjects', async (c) => {
  const user = c.get('user');
  const semesterId = c.req.query('semester_id');
  let query = `SELECT s.*, sem.name as semester_name
               FROM subjects s
               LEFT JOIN semesters sem ON sem.id = s.semester_id
               WHERE s.user_id = ?`;
  const params: string[] = [user.id];

  if (semesterId) {
    query += ' AND s.semester_id = ?';
    params.push(semesterId);
  }
  query += ' ORDER BY s.created_at DESC';

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ subjects: rows.results });
});

academic.post('/subjects', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    semester_id?: string | null;
    code?: string;
    name?: string;
    lecturer?: string;
    credit_hours?: number;
    color?: string;
  }>();

  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Subject name is required.' }, 400);

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO subjects (id, user_id, semester_id, code, name, lecturer, credit_hours, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.semester_id || null,
      (body.code ?? '').trim(),
      name,
      (body.lecturer ?? '').trim(),
      Number(body.credit_hours ?? 3),
      (body.color ?? '#567C8B').trim()
    )
    .run();

  return c.json({ id, message: 'Subject created' }, 201);
});

academic.put('/subjects/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{
    semester_id?: string | null;
    code?: string;
    name?: string;
    lecturer?: string;
    credit_hours?: number;
    color?: string;
  }>();

  const name = (body.name ?? '').trim();
  if (!name) return c.json({ error: 'Subject name is required.' }, 400);

  const res = await c.env.DB.prepare(
    `UPDATE subjects
     SET semester_id = ?, code = ?, name = ?, lecturer = ?, credit_hours = ?, color = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.semester_id || null,
      (body.code ?? '').trim(),
      name,
      (body.lecturer ?? '').trim(),
      Number(body.credit_hours ?? 3),
      (body.color ?? '#567C8B').trim(),
      id,
      user.id
    )
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Subject not found.' }, 404);
  return c.json({ message: 'Subject updated' });
});

academic.delete('/subjects/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Subject not found.' }, 404);
  return c.json({ message: 'Subject deleted' });
});

// --- Academic Records ---
academic.get('/records', async (c) => {
  const user = c.get('user');
  const subjectId = c.req.query('subject_id');
  let query = `SELECT r.*, s.name as subject_name, s.code as subject_code
               FROM academic_records r
               JOIN subjects s ON s.id = r.subject_id
               WHERE r.user_id = ?`;
  const params: string[] = [user.id];

  if (subjectId) {
    query += ' AND r.subject_id = ?';
    params.push(subjectId);
  }
  query += ' ORDER BY r.created_at DESC';

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ records: rows.results });
});

academic.post('/records', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string;
    assessment_name?: string;
    assessment_type?: string;
    marks_obtained?: number;
    max_marks?: number;
    grade?: string;
    remarks?: string;
  }>();

  if (!body.subject_id || !body.assessment_name?.trim()) {
    return c.json({ error: 'Subject and assessment name are required.' }, 400);
  }

  const maxMarks = Number(body.max_marks ?? 100);
  const marksObtained = Number(body.marks_obtained ?? 0);
  if (maxMarks <= 0 || marksObtained < 0) {
    return c.json({ error: 'Invalid marks values.' }, 400);
  }

  const percentage = Math.round((marksObtained / maxMarks) * 10000) / 100;
  const id = generateId();

  await c.env.DB.prepare(
    `INSERT INTO academic_records (id, user_id, subject_id, assessment_name, assessment_type, marks_obtained, max_marks, percentage, grade, remarks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id,
      body.assessment_name.trim(),
      (body.assessment_type ?? 'Assignment').trim(),
      marksObtained,
      maxMarks,
      percentage,
      (body.grade ?? '').trim(),
      (body.remarks ?? '').trim()
    )
    .run();

  return c.json({ id, percentage, message: 'Academic record added' }, 201);
});

academic.delete('/records/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM academic_records WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Record not found.' }, 404);
  return c.json({ message: 'Record deleted' });
});

export default academic;
