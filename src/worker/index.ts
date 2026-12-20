import { Hono } from 'hono';
import { Env, AppVariables } from './types';
import auth from './routes/auth';
import academic from './routes/academic';
import assignments from './routes/assignments';
import timetable from './routes/timetable';
import attendance from './routes/attendance';
import finance from './routes/finance';
import savings from './routes/savings';
import notifications from './routes/notifications';
import admin from './routes/admin';
import study from './routes/study';
import preferences from './routes/preferences';
import exams from './routes/exams';
import locker from './routes/locker';
import { runAssignmentReminders } from './cron';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

app.get('/api/health', (c) => {
  return c.json({ status: 'ok', app: 'EduPulse', timestamp: new Date().toISOString() });
});

app.route('/api/auth', auth);
app.route('/api/academic', academic);
app.route('/api/assignments', assignments);
app.route('/api/timetable', timetable);
app.route('/api/attendance', attendance);
app.route('/api/finance', finance);
app.route('/api/savings', savings);
app.route('/api/notifications', notifications);
app.route('/api/admin', admin);
app.route('/api/study', study);
app.route('/api/preferences', preferences);
app.route('/api/exams', exams);
app.route('/api/locker', locker);

app.onError((err, c) => {
  console.error('Worker error:', err);
  return c.json({ error: 'An unexpected server error occurred.' }, 500);
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runAssignmentReminders(env));
  },
};
