import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';

const preferences = new Hono<{ Bindings: Env; Variables: AppVariables }>();
preferences.use('*', requireAuth);

const DEFAULT_PREFS = {
  theme_mode: 'light',
  accent_color: '#567C8B',
  subject_colors: {} as Record<string, string>,
  assignment_colors: {} as Record<string, string>,
  finance_colors: {
    Food: '#E68A5C',
    Transportation: '#4DA8DA',
    'Study materials': '#8B7EC8',
    Shopping: '#E07A8B',
    Bills: '#E5A93C',
    Accommodation: '#567C8B',
    Savings: '#3EB489',
  } as Record<string, string>,
  goal_colors: {} as Record<string, string>,
};

preferences.get('/', async (c) => {
  const user = c.get('user');
  const row = await c.env.DB.prepare('SELECT * FROM user_preferences WHERE user_id = ?')
    .bind(user.id)
    .first<{
      theme_mode: 'light' | 'dark';
      accent_color: string;
      subject_colors_json: string;
      assignment_colors_json: string;
      finance_colors_json: string;
      goal_colors_json: string;
    }>();

  if (!row) {
    return c.json({ preferences: DEFAULT_PREFS });
  }

  return c.json({
    preferences: {
      theme_mode: row.theme_mode,
      accent_color: row.accent_color,
      subject_colors: JSON.parse(row.subject_colors_json || '{}'),
      assignment_colors: JSON.parse(row.assignment_colors_json || '{}'),
      finance_colors: JSON.parse(row.finance_colors_json || '{}'),
      goal_colors: JSON.parse(row.goal_colors_json || '{}'),
    },
  });
});

preferences.put('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    theme_mode?: 'light' | 'dark';
    accent_color?: string;
    subject_colors?: Record<string, string>;
    assignment_colors?: Record<string, string>;
    finance_colors?: Record<string, string>;
    goal_colors?: Record<string, string>;
  }>();

  const existing = await c.env.DB.prepare('SELECT * FROM user_preferences WHERE user_id = ?')
    .bind(user.id)
    .first<{
      theme_mode: 'light' | 'dark';
      accent_color: string;
      subject_colors_json: string;
      assignment_colors_json: string;
      finance_colors_json: string;
      goal_colors_json: string;
    }>();

  const themeMode = body.theme_mode ?? existing?.theme_mode ?? DEFAULT_PREFS.theme_mode;
  const accentColor = body.accent_color ?? existing?.accent_color ?? DEFAULT_PREFS.accent_color;
  const subjectColors = body.subject_colors
    ? JSON.stringify(body.subject_colors)
    : existing?.subject_colors_json ?? JSON.stringify(DEFAULT_PREFS.subject_colors);
  const assignmentColors = body.assignment_colors
    ? JSON.stringify(body.assignment_colors)
    : existing?.assignment_colors_json ?? JSON.stringify(DEFAULT_PREFS.assignment_colors);
  const financeColors = body.finance_colors
    ? JSON.stringify(body.finance_colors)
    : existing?.finance_colors_json ?? JSON.stringify(DEFAULT_PREFS.finance_colors);
  const goalColors = body.goal_colors
    ? JSON.stringify(body.goal_colors)
    : existing?.goal_colors_json ?? JSON.stringify(DEFAULT_PREFS.goal_colors);

  await c.env.DB.prepare(
    `INSERT INTO user_preferences (
       user_id, theme_mode, accent_color, subject_colors_json, assignment_colors_json, finance_colors_json, goal_colors_json, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       theme_mode = excluded.theme_mode,
       accent_color = excluded.accent_color,
       subject_colors_json = excluded.subject_colors_json,
       assignment_colors_json = excluded.assignment_colors_json,
       finance_colors_json = excluded.finance_colors_json,
       goal_colors_json = excluded.goal_colors_json,
       updated_at = datetime('now')`
  )
    .bind(user.id, themeMode, accentColor, subjectColors, assignmentColors, financeColors, goalColors)
    .run();

  return c.json({ message: 'Preferences saved' });
});

preferences.post('/reset', async (c) => {
  const user = c.get('user');
  await c.env.DB.prepare('DELETE FROM user_preferences WHERE user_id = ?').bind(user.id).run();
  return c.json({ preferences: DEFAULT_PREFS, message: 'Preferences reset to default' });
});

export default preferences;
