import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth, requireAdmin } from '../lib/auth';
import { generateId } from '../lib/crypto';

const admin = new Hono<{ Bindings: Env; Variables: AppVariables }>();
admin.use('*', requireAuth, requireAdmin);

admin.get('/stats', async (c) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [totalUsers, students, activeAccounts, inactiveAccounts, newRegistrations] = await Promise.all([
    c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'active'").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'inactive'").first<{ count: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND created_at > ?")
      .bind(sevenDaysAgo)
      .first<{ count: number }>(),
  ]);

  return c.json({
    total_users: totalUsers?.count ?? 0,
    total_students: students?.count ?? 0,
    active_accounts: activeAccounts?.count ?? 0,
    inactive_accounts: inactiveAccounts?.count ?? 0,
    new_registrations_7d: newRegistrations?.count ?? 0,
  });
});

// Privacy-preserving user list: never exposes private academic or financial records
admin.get('/users', async (c) => {
  const search = (c.req.query('search') ?? '').trim().toLowerCase();
  const status = c.req.query('status');

  let query = `SELECT id, full_name, email, role, status, institution, current_semester, created_at
               FROM users WHERE 1=1`;
  const params: string[] = [];

  if (search) {
    query += ' AND (LOWER(full_name) LIKE ? OR LOWER(email) LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status && ['active', 'inactive'].includes(status)) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC LIMIT 200';
  const rows = await c.env.DB.prepare(query).bind(...params).all();
  return c.json({ users: rows.results });
});

admin.patch('/users/:id/status', async (c) => {
  const adminUser = c.get('user');
  const targetId = c.req.param('id');
  const body = await c.req.json<{ status?: 'active' | 'inactive' }>();

  if (!body.status || !['active', 'inactive'].includes(body.status)) {
    return c.json({ error: 'Invalid status.' }, 400);
  }
  if (targetId === adminUser.id) {
    return c.json({ error: 'Cannot change your own account status.' }, 400);
  }

  const res = await c.env.DB.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(body.status, targetId)
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'User not found.' }, 404);

  await c.env.DB.prepare(
    'INSERT INTO admin_activity_logs (id, admin_user_id, action, target_user_id, details) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(generateId(), adminUser.id, 'USER_STATUS_CHANGE', targetId, `Set status to ${body.status}`)
    .run();

  return c.json({ message: `User status updated to ${body.status}` });
});

admin.get('/logs', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT l.*, u.full_name as admin_name, u.email as admin_email
     FROM admin_activity_logs l
     JOIN users u ON u.id = l.admin_user_id
     ORDER BY l.created_at DESC LIMIT 100`
  ).all();
  return c.json({ logs: rows.results });
});

admin.get('/settings', async (c) => {
  const rows = await c.env.DB.prepare('SELECT key, value, updated_at FROM system_settings').all();
  return c.json({ settings: rows.results });
});

admin.put('/settings', async (c) => {
  const adminUser = c.get('user');
  const body = await c.req.json<Record<string, string>>();

  const stmts: D1PreparedStatement[] = [];
  for (const [key, value] of Object.entries(body)) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
      ).bind(key, String(value))
    );
  }

  if (stmts.length > 0) {
    stmts.push(
      c.env.DB.prepare(
        'INSERT INTO admin_activity_logs (id, admin_user_id, action, details) VALUES (?, ?, ?, ?)'
      ).bind(generateId(), adminUser.id, 'SYSTEM_SETTINGS_UPDATE', `Updated keys: ${Object.keys(body).join(', ')}`)
    );
    await c.env.DB.batch(stmts);
  }

  return c.json({ message: 'System settings updated' });
});

export default admin;
