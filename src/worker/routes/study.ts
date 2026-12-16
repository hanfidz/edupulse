import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const study = new Hono<{ Bindings: Env; Variables: AppVariables }>();
study.use('*', requireAuth);

study.get('/sessions', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    'SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
  )
    .bind(user.id)
    .all();

  const datesRes = await c.env.DB.prepare(
    `SELECT DISTINCT session_date FROM study_sessions
     WHERE user_id = ? AND session_type IN ('pomodoro', 'focus')
     ORDER BY session_date DESC LIMIT 60`
  )
    .bind(user.id)
    .all<{ session_date: string }>();

  // Calculate study streak
  let streak = 0;
  const dateSet = new Set(datesRes.results.map((r) => r.session_date));
  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (dateSet.has(key)) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }

  return c.json({ sessions: rows.results, streak });
});

study.post('/sessions', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    duration_minutes?: number;
    session_type?: 'pomodoro' | 'focus' | 'short_break';
    notes?: string;
  }>();

  const duration = Math.round(Number(body.duration_minutes ?? 25));
  if (duration <= 0) return c.json({ error: 'Duration must be positive.' }, 400);

  const id = generateId();
  const today = new Date().toISOString().slice(0, 10);

  await c.env.DB.prepare(
    `INSERT INTO study_sessions (id, user_id, subject_id, subject_name, duration_minutes, session_type, session_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id || null,
      (body.subject_name ?? 'General Study').trim(),
      duration,
      body.session_type ?? 'pomodoro',
      today,
      (body.notes ?? '').trim()
    )
    .run();

  return c.json({ id, message: 'Study session logged' }, 201);
});

study.get('/goals', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    'SELECT * FROM study_goals WHERE user_id = ? ORDER BY is_completed ASC, created_at DESC'
  )
    .bind(user.id)
    .all();
  return c.json({ goals: rows.results });
});

study.post('/goals', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ title?: string; target_minutes?: number }>();
  const title = (body.title ?? '').trim();
  if (!title) return c.json({ error: 'Goal title is required.' }, 400);

  const id = generateId();
  const today = new Date().toISOString().slice(0, 10);
  await c.env.DB.prepare(
    'INSERT INTO study_goals (id, user_id, title, target_minutes, goal_date) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(id, user.id, title, Math.max(10, Math.round(Number(body.target_minutes ?? 60))), today)
    .run();

  return c.json({ id, message: 'Study goal created' }, 201);
});

study.patch('/goals/:id/toggle', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ is_completed?: boolean }>();

  await c.env.DB.prepare(
    "UPDATE study_goals SET is_completed = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  )
    .bind(body.is_completed ? 1 : 0, id, user.id)
    .run();

  return c.json({ message: 'Goal updated' });
});

study.delete('/goals/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM study_goals WHERE id = ? AND user_id = ?').bind(id, user.id).run();
  return c.json({ message: 'Goal deleted' });
});

export default study;
