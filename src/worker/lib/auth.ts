import { Context, Next } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { Env, AppVariables, AuthUser } from '../types';
import { generateId, generateToken, sha256 } from './crypto';

const SESSION_COOKIE_NAME = 'edupulse_session';
const SESSION_DURATION_DAYS = 7;

export async function createSession(
  db: D1Database,
  userId: string,
  rememberMe = true
): Promise<{ token: string; expiresAt: string }> {
  const token = generateToken(32);
  const tokenHash = await sha256(token);
  const days = rememberMe ? SESSION_DURATION_DAYS : 1;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  await db
    .prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)')
    .bind(generateId(), userId, tokenHash, expiresAt)
    .run();

  return { token, expiresAt };
}

export function setSessionCookie(c: Context<{ Bindings: Env; Variables: AppVariables }>, token: string, rememberMe = true) {
  const isProd = c.env.ENVIRONMENT === 'production';
  const maxAge = rememberMe ? SESSION_DURATION_DAYS * 24 * 60 * 60 : 24 * 60 * 60;
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'Lax',
    path: '/',
    maxAge,
  });
}

export function clearSessionCookie(c: Context<{ Bindings: Env; Variables: AppVariables }>) {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
}

export async function getSessionToken(c: Context<{ Bindings: Env; Variables: AppVariables }>): Promise<string | undefined> {
  return getCookie(c, SESSION_COOKIE_NAME);
}

export async function requireAuth(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  next: Next
) {
  const token = await getSessionToken(c);
  if (!token) {
    return c.json({ error: 'Authentication required' }, 401);
  }

  const tokenHash = await sha256(token);
  const row = await c.env.DB.prepare(
    `SELECT u.id, u.full_name, u.email, u.role, u.status, u.institution, u.programme,
            u.current_semester, u.academic_year, u.currency, u.timezone, u.onboarding_completed,
            u.created_at, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first<AuthUser & { expires_at: string }>();

  if (!row) {
    clearSessionCookie(c);
    return c.json({ error: 'Invalid or expired session' }, 401);
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    clearSessionCookie(c);
    return c.json({ error: 'Session expired. Please log in again.' }, 401);
  }

  if (row.status !== 'active') {
    return c.json({ error: 'Account is deactivated. Please contact an administrator.' }, 403);
  }

  const { expires_at: _, ...user } = row;
  c.set('user', user);
  await next();
}

export async function requireAdmin(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  next: Next
) {
  const user = c.get('user');
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Administrator access required' }, 403);
  }
  await next();
}

export async function checkRateLimit(db: D1Database, email: string): Promise<boolean> {
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const result = await db
    .prepare(
      `SELECT COUNT(*) as fail_count FROM login_attempts
       WHERE email = ? AND success = 0 AND attempted_at > ?`
    )
    .bind(email.toLowerCase(), fifteenMinsAgo)
    .first<{ fail_count: number }>();

  return (result?.fail_count ?? 0) < 10;
}

export async function recordLoginAttempt(
  db: D1Database,
  email: string,
  ip: string,
  success: boolean
): Promise<void> {
  await db
    .prepare('INSERT INTO login_attempts (id, email, ip_address, success) VALUES (?, ?, ?, ?)')
    .bind(generateId(), email.toLowerCase(), ip, success ? 1 : 0)
    .run();
}
