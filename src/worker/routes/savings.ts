import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const savings = new Hono<{ Bindings: Env; Variables: AppVariables }>();
savings.use('*', requireAuth);

savings.get('/', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare('SELECT * FROM savings_goals WHERE user_id = ? ORDER BY created_at DESC')
    .bind(user.id)
    .all();
  return c.json({ goals: rows.results });
});

savings.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    name?: string;
    target_amount_sen?: number;
    current_amount_sen?: number;
    target_date?: string;
    is_reserved?: boolean;
  }>();

  const name = (body.name ?? '').trim();
  const targetSen = Math.round(Number(body.target_amount_sen ?? 0));
  const currentSen = Math.max(0, Math.round(Number(body.current_amount_sen ?? 0)));

  if (!name || targetSen <= 0) {
    return c.json({ error: 'Goal name and positive target amount are required.' }, 400);
  }

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO savings_goals (id, user_id, name, target_amount_sen, current_amount_sen, target_date, is_reserved)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, name, targetSen, currentSen, (body.target_date ?? '').trim(), body.is_reserved === false ? 0 : 1)
    .run();

  return c.json({ id, message: 'Savings goal created' }, 201);
});

savings.post('/:id/contribute', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ amount_sen?: number; notes?: string }>();
  const amountSen = Math.round(Number(body.amount_sen ?? 0));

  if (amountSen <= 0) {
    return c.json({ error: 'Contribution amount must be positive.' }, 400);
  }

  const goal = await c.env.DB.prepare('SELECT id FROM savings_goals WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first();
  if (!goal) return c.json({ error: 'Savings goal not found.' }, 404);

  const today = new Date().toISOString().slice(0, 10);
  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE savings_goals SET current_amount_sen = current_amount_sen + ?, updated_at = datetime(\'now\') WHERE id = ? AND user_id = ?'
    ).bind(amountSen, id, user.id),
    c.env.DB.prepare(
      `INSERT INTO savings_contributions (id, user_id, goal_id, amount_sen, contribution_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(generateId(), user.id, id, amountSen, today, (body.notes ?? '').trim()),
  ]);

  return c.json({ message: 'Contribution added' });
});

savings.patch('/:id/reserved', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{ is_reserved?: boolean }>();

  const res = await c.env.DB.prepare(
    "UPDATE savings_goals SET is_reserved = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  )
    .bind(body.is_reserved ? 1 : 0, id, user.id)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Savings goal not found.' }, 404);
  return c.json({ message: 'Reserved status updated' });
});

savings.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Savings goal not found.' }, 404);
  return c.json({ message: 'Savings goal deleted' });
});

export default savings;
