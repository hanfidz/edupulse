import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const assignments = new Hono<{ Bindings: Env; Variables: AppVariables }>();
assignments.use('*', requireAuth);

function resolveProgress(status: string, rawProgress?: number): number {
  if (status === 'Completed') return 100;
  if (status === 'Not Started') return 0;
  const p = typeof rawProgress === 'number' && !Number.isNaN(rawProgress) ? Math.round(rawProgress) : 50;
  return Math.max(0, Math.min(100, p));
}

assignments.get('/', async (c) => {
  const user = c.get('user');
  const status = c.req.query('status');
  const priority = c.req.query('priority');
  const subjectId = c.req.query('subject_id');

  let query = `SELECT a.*, s.name as subject_name, s.code as subject_code, s.color as subject_color
               FROM assignments a
               LEFT JOIN subjects s ON s.id = a.subject_id
               WHERE a.user_id = ?`;
  const params: string[] = [user.id];

  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }
  if (priority) {
    query += ' AND a.priority = ?';
    params.push(priority);
  }
  if (subjectId) {
    query += ' AND a.subject_id = ?';
    params.push(subjectId);
  }

  query += ' ORDER BY a.due_date ASC';

  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ assignments: rows.results });
});

assignments.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string | null;
    title?: string;
    description?: string;
    assignment_type?: string;
    date_assigned?: string;
    due_date?: string;
    priority?: string;
    status?: string;
    progress?: number;
    notes?: string;
  }>();

  const title = (body.title ?? '').trim();
  const dueDate = (body.due_date ?? '').trim();
  if (!title || !dueDate) {
    return c.json({ error: 'Title and due date are required.' }, 400);
  }

  const id = generateId();
  const status = body.status ?? 'Not Started';
  const progress = resolveProgress(status, body.progress);
  const completedAt = status === 'Completed' ? new Date().toISOString() : null;

  await c.env.DB.prepare(
    `INSERT INTO assignments (
       id, user_id, subject_id, title, description, assignment_type,
       date_assigned, due_date, priority, status, progress, notes, completed_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id || null,
      title,
      (body.description ?? '').trim(),
      body.assignment_type ?? 'Assignment',
      (body.date_assigned ?? '').trim(),
      dueDate,
      body.priority ?? 'Medium',
      status,
      progress,
      (body.notes ?? '').trim(),
      completedAt
    )
    .run();

  return c.json({ id, message: 'Assignment created' }, 201);
});

assignments.put('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{
    subject_id?: string | null;
    title?: string;
    description?: string;
    assignment_type?: string;
    date_assigned?: string;
    due_date?: string;
    priority?: string;
    status?: string;
    progress?: number;
    notes?: string;
  }>();

  const title = (body.title ?? '').trim();
  const dueDate = (body.due_date ?? '').trim();
  if (!title || !dueDate) {
    return c.json({ error: 'Title and due date are required.' }, 400);
  }

  const status = body.status ?? 'Not Started';
  const progress = resolveProgress(status, body.progress);
  const completedAt = status === 'Completed' ? new Date().toISOString() : null;

  const res = await c.env.DB.prepare(
    `UPDATE assignments
     SET subject_id = ?, title = ?, description = ?, assignment_type = ?,
         date_assigned = ?, due_date = ?, priority = ?, status = ?, progress = ?, notes = ?,
         completed_at = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.subject_id || null,
      title,
      (body.description ?? '').trim(),
      body.assignment_type ?? 'Assignment',
      (body.date_assigned ?? '').trim(),
      dueDate,
      body.priority ?? 'Medium',
      status,
      progress,
      (body.notes ?? '').trim(),
      completedAt,
      id,
      user.id
    )
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Assignment not found.' }, 404);
  return c.json({ message: 'Assignment updated' });
});

assignments.patch('/:id/status', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ status?: string; progress?: number }>();
  const status = body.status;

  if (!status || !['Not Started', 'In Progress', 'Completed'].includes(status)) {
    return c.json({ error: 'Invalid status.' }, 400);
  }

  const progress = resolveProgress(status, body.progress);
  const completedAt = status === 'Completed' ? new Date().toISOString() : null;
  const res = await c.env.DB.prepare(
    `UPDATE assignments SET status = ?, progress = ?, completed_at = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(status, progress, completedAt, id, user.id)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Assignment not found.' }, 404);
  return c.json({ message: 'Status updated', status, progress });
});

assignments.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM assignments WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Assignment not found.' }, 404);
  return c.json({ message: 'Assignment deleted' });
});

export default assignments;
