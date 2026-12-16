import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';

const notifications = new Hono<{ Bindings: Env; Variables: AppVariables }>();
notifications.use('*', requireAuth);

notifications.get('/', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100'
  )
    .bind(user.id)
    .all();

  const unreadRes = await c.env.DB.prepare(
    'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = ? AND is_read = 0'
  )
    .bind(user.id)
    .first<{ unread_count: number }>();

  return c.json({
    notifications: rows.results,
    unread_count: unreadRes?.unread_count ?? 0,
  });
});

notifications.patch('/:id/read', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  return c.json({ message: 'Marked as read' });
});

notifications.post('/read-all', async (c) => {
  const user = c.get('user');
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').bind(user.id).run();
  return c.json({ message: 'All notifications marked as read' });
});

notifications.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  return c.json({ message: 'Notification deleted' });
});

notifications.get('/preferences', async (c) => {
  const user = c.get('user');
  const prefs = await c.env.DB.prepare('SELECT * FROM notification_preferences WHERE user_id = ?')
    .bind(user.id)
    .first();
  return c.json({ preferences: prefs });
});

notifications.put('/preferences', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    remind_7_days?: boolean;
    remind_3_days?: boolean;
    remind_1_day?: boolean;
    remind_due_date?: boolean;
    remind_overdue?: boolean;
    daily_budget_alerts?: boolean;
    browser_push_enabled?: boolean;
  }>();

  await c.env.DB.prepare(
    `UPDATE notification_preferences
     SET remind_7_days = ?, remind_3_days = ?, remind_1_day = ?, remind_due_date = ?,
         remind_overdue = ?, daily_budget_alerts = ?, browser_push_enabled = ?,
         updated_at = datetime('now')
     WHERE user_id = ?`
  )
    .bind(
      body.remind_7_days ? 1 : 0,
      body.remind_3_days ? 1 : 0,
      body.remind_1_day ? 1 : 0,
      body.remind_due_date ? 1 : 0,
      body.remind_overdue ? 1 : 0,
      body.daily_budget_alerts ? 1 : 0,
      body.browser_push_enabled ? 1 : 0,
      user.id
    )
    .run();

  return c.json({ message: 'Notification preferences updated' });
});

export default notifications;
