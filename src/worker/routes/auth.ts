import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import {
  generateId,
  generateRecoveryCode,
  hashPassword,
  sha256,
  verifyPassword,
} from '../lib/crypto';
import {
  checkRateLimit,
  clearSessionCookie,
  createSession,
  getSessionToken,
  recordLoginAttempt,
  requireAuth,
  setSessionCookie,
} from '../lib/auth';

const auth = new Hono<{ Bindings: Env; Variables: AppVariables }>();

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

auth.post('/register', async (c) => {
  const body = await c.req.json<{
    full_name?: string;
    email?: string;
    password?: string;
    confirm_password?: string;
  }>();

  const fullName = (body.full_name ?? '').trim();
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const confirmPassword = body.confirm_password ?? '';

  if (!fullName || fullName.length < 2) {
    return c.json({ error: 'Full name must be at least 2 characters.' }, 400);
  }
  if (!isValidEmail(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (password.length < 8) {
    return c.json({ error: 'Password must be at least 8 characters.' }, 400);
  }
  if (password !== confirmPassword) {
    return c.json({ error: 'Passwords do not match.' }, 400);
  }

  const regSetting = await c.env.DB.prepare(
    "SELECT value FROM system_settings WHERE key = 'allow_student_registration'"
  ).first<{ value: string }>();
  if (regSetting && regSetting.value === 'false') {
    return c.json({ error: 'Student registration is currently disabled.' }, 403);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first();
  if (existing) {
    return c.json({ error: 'An account with this email already exists.' }, 409);
  }

  const userId = generateId();
  const passwordHash = await hashPassword(password);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO users (id, full_name, email, password_hash, role, status, currency, timezone)
       VALUES (?, ?, ?, ?, 'student', 'active', 'MYR', 'Asia/Kuala_Lumpur')`
    ).bind(userId, fullName, email, passwordHash),
    c.env.DB.prepare(
      'INSERT INTO notification_preferences (id, user_id) VALUES (?, ?)'
    ).bind(generateId(), userId),
    c.env.DB.prepare(
      `INSERT INTO semesters (id, user_id, name, is_current) VALUES (?, ?, 'Semester 1', 1)`
    ).bind(generateId(), userId),
  ]);

  const { token } = await createSession(c.env.DB, userId, true);
  setSessionCookie(c, token, true);

  return c.json({
    message: 'Registration successful',
    user: {
      id: userId,
      full_name: fullName,
      email,
      role: 'student',
      onboarding_completed: 0,
      currency: 'MYR',
      timezone: 'Asia/Kuala_Lumpur',
    },
  }, 201);
});

auth.post('/login', async (c) => {
  const body = await c.req.json<{
    email?: string;
    password?: string;
    remember_me?: boolean;
  }>();

  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const rememberMe = body.remember_me ?? true;
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';

  if (!email || !password) {
    return c.json({ error: 'Email and password are required.' }, 400);
  }

  const allowed = await checkRateLimit(c.env.DB, email);
  if (!allowed) {
    return c.json({ error: 'Too many failed login attempts. Please try again in 15 minutes.' }, 429);
  }

  const user = await c.env.DB.prepare(
    `SELECT id, full_name, email, password_hash, role, status, onboarding_completed, currency, timezone
     FROM users WHERE email = ?`
  )
    .bind(email)
    .first<{
      id: string;
      full_name: string;
      email: string;
      password_hash: string;
      role: string;
      status: string;
      onboarding_completed: number;
      currency: string;
      timezone: string;
    }>();

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    await recordLoginAttempt(c.env.DB, email, ip, false);
    return c.json({ error: 'Invalid email or password.' }, 401);
  }

  if (user.role !== 'student') {
    return c.json({ error: 'Please use the Administrator Login portal.' }, 403);
  }

  if (user.status !== 'active') {
    return c.json({ error: 'Your account has been deactivated.' }, 403);
  }

  await recordLoginAttempt(c.env.DB, email, ip, true);
  const { token } = await createSession(c.env.DB, user.id, rememberMe);
  setSessionCookie(c, token, rememberMe);

  return c.json({
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      onboarding_completed: user.onboarding_completed,
      currency: user.currency,
      timezone: user.timezone,
    },
  });
});

auth.post('/admin-login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>();
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';

  if (!email || !password) {
    return c.json({ error: 'Email and password are required.' }, 400);
  }

  const allowed = await checkRateLimit(c.env.DB, email);
  if (!allowed) {
    return c.json({ error: 'Too many failed login attempts. Please try again later.' }, 429);
  }

  const user = await c.env.DB.prepare(
    `SELECT id, full_name, email, password_hash, role, status FROM users WHERE email = ?`
  )
    .bind(email)
    .first<{
      id: string;
      full_name: string;
      email: string;
      password_hash: string;
      role: string;
      status: string;
    }>();

  if (!user || user.role !== 'admin' || !(await verifyPassword(password, user.password_hash))) {
    await recordLoginAttempt(c.env.DB, email, ip, false);
    return c.json({ error: 'Invalid administrator credentials.' }, 401);
  }

  if (user.status !== 'active') {
    return c.json({ error: 'Administrator account is inactive.' }, 403);
  }

  await recordLoginAttempt(c.env.DB, email, ip, true);
  const { token } = await createSession(c.env.DB, user.id, false);
  setSessionCookie(c, token, false);

  return c.json({
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
});

// Server-side admin provisioning endpoint protected by ADMIN_PROVISION_SECRET
auth.post('/provision-admin', async (c) => {
  const secret = c.req.header('X-Admin-Provision-Secret');
  if (!c.env.ADMIN_PROVISION_SECRET || secret !== c.env.ADMIN_PROVISION_SECRET) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const body = await c.req.json<{ full_name?: string; email?: string; password?: string }>();
  const fullName = (body.full_name ?? 'System Administrator').trim();
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';

  if (!isValidEmail(email) || password.length < 10) {
    return c.json({ error: 'Valid email and password (min 10 chars) required.' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) {
    return c.json({ error: 'Account already exists.' }, 409);
  }

  const id = generateId();
  const passwordHash = await hashPassword(password);
  await c.env.DB.prepare(
    `INSERT INTO users (id, full_name, email, password_hash, role, status, onboarding_completed)
     VALUES (?, ?, ?, ?, 'admin', 'active', 1)`
  )
    .bind(id, fullName, email, passwordHash)
    .run();

  return c.json({ message: 'Administrator provisioned', id, email }, 201);
});

auth.post('/logout', async (c) => {
  const token = await getSessionToken(c);
  if (token) {
    const tokenHash = await sha256(token);
    await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  clearSessionCookie(c);
  return c.json({ message: 'Logged out' });
});

auth.get('/me', requireAuth, async (c) => {
  return c.json({ user: c.get('user') });
});

auth.post('/onboarding', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    full_name?: string;
    institution?: string;
    programme?: string;
    current_semester?: string;
    academic_year?: string;
    currency?: string;
    timezone?: string;
  }>();

  const fullName = (body.full_name ?? user.full_name).trim();
  if (!fullName) {
    return c.json({ error: 'Full name is required.' }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE users
     SET full_name = ?, institution = ?, programme = ?, current_semester = ?,
         academic_year = ?, currency = ?, timezone = ?, onboarding_completed = 1,
         updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      fullName,
      (body.institution ?? '').trim(),
      (body.programme ?? '').trim(),
      (body.current_semester ?? 'Semester 1').trim(),
      (body.academic_year ?? '').trim(),
      (body.currency ?? 'MYR').trim(),
      (body.timezone ?? 'Asia/Kuala_Lumpur').trim(),
      user.id
    )
    .run();

  return c.json({ message: 'Onboarding completed' });
});

auth.put('/profile', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    full_name?: string;
    institution?: string;
    programme?: string;
    current_semester?: string;
    academic_year?: string;
    currency?: string;
    timezone?: string;
  }>();

  const fullName = (body.full_name ?? user.full_name).trim();
  if (!fullName) {
    return c.json({ error: 'Full name is required.' }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE users
     SET full_name = ?, institution = ?, programme = ?, current_semester = ?,
         academic_year = ?, currency = ?, timezone = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      fullName,
      (body.institution ?? '').trim(),
      (body.programme ?? '').trim(),
      (body.current_semester ?? user.current_semester).trim(),
      (body.academic_year ?? user.academic_year).trim(),
      (body.currency ?? user.currency).trim(),
      (body.timezone ?? user.timezone).trim(),
      user.id
    )
    .run();

  return c.json({ message: 'Profile updated' });
});

auth.post('/change-password', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ current_password?: string; new_password?: string }>();
  const currentPassword = body.current_password ?? '';
  const newPassword = body.new_password ?? '';

  if (newPassword.length < 8) {
    return c.json({ error: 'New password must be at least 8 characters.' }, 400);
  }

  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
    .bind(user.id)
    .first<{ password_hash: string }>();

  if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
    return c.json({ error: 'Current password is incorrect.' }, 400);
  }

  const newHash = await hashPassword(newPassword);
  await c.env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(newHash, user.id)
    .run();

  return c.json({ message: 'Password updated successfully.' });
});

auth.post('/recovery-code/generate', requireAuth, async (c) => {
  const user = c.get('user');
  const code = generateRecoveryCode();
  const codeHash = await sha256(code);
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

  await c.env.DB.prepare('DELETE FROM password_recovery_tokens WHERE user_id = ?').bind(user.id).run();
  await c.env.DB.prepare(
    'INSERT INTO password_recovery_tokens (id, user_id, code_hash, expires_at) VALUES (?, ?, ?, ?)'
  )
    .bind(generateId(), user.id, codeHash, expiresAt)
    .run();

  return c.json({
    recovery_code: code,
    expires_at: expiresAt,
    note: 'Save this recovery code securely. It will not be shown again.',
  });
});

auth.post('/recovery-code/reset', async (c) => {
  const body = await c.req.json<{
    email?: string;
    recovery_code?: string;
    new_password?: string;
  }>();

  const email = (body.email ?? '').trim().toLowerCase();
  const code = (body.recovery_code ?? '').trim().toUpperCase();
  const newPassword = body.new_password ?? '';

  if (!email || !code || newPassword.length < 8) {
    return c.json({ error: 'Email, recovery code, and new password (min 8 chars) are required.' }, 400);
  }

  const user = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>();

  if (!user) {
    return c.json({ error: 'Invalid email or recovery code.' }, 400);
  }

  const codeHash = await sha256(code);
  const token = await c.env.DB.prepare(
    `SELECT id, expires_at, used_at FROM password_recovery_tokens
     WHERE user_id = ? AND code_hash = ?`
  )
    .bind(user.id, codeHash)
    .first<{ id: string; expires_at: string; used_at: string | null }>();

  if (!token || token.used_at || new Date(token.expires_at).getTime() < Date.now()) {
    return c.json({ error: 'Invalid or expired recovery code.' }, 400);
  }

  const newHash = await hashPassword(newPassword);
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(
      newHash,
      user.id
    ),
    c.env.DB.prepare("UPDATE password_recovery_tokens SET used_at = datetime('now') WHERE id = ?").bind(token.id),
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
  ]);

  return c.json({ message: 'Password reset successful. Please log in.' });
});

auth.get('/export', requireAuth, async (c) => {
  const user = c.get('user');
  const [semesters, subjects, records, assignments, timetable, attendance, accounts, transactions, savings] =
    await Promise.all([
      c.env.DB.prepare('SELECT * FROM semesters WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM subjects WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM academic_records WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM assignments WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM timetable_entries WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM attendance_records WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM financial_accounts WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM transactions WHERE user_id = ?').bind(user.id).all(),
      c.env.DB.prepare('SELECT * FROM savings_goals WHERE user_id = ?').bind(user.id).all(),
    ]);

  return c.json({
    exported_at: new Date().toISOString(),
    profile: user,
    semesters: semesters.results,
    subjects: subjects.results,
    academic_records: records.results,
    assignments: assignments.results,
    timetable: timetable.results,
    attendance: attendance.results,
    financial_accounts: accounts.results,
    transactions: transactions.results,
    savings_goals: savings.results,
  });
});

auth.delete('/account', requireAuth, async (c) => {
  const user = c.get('user');
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
  clearSessionCookie(c);
  return c.json({ message: 'Account deleted permanently.' });
});

export default auth;
