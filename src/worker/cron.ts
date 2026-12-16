import { Env } from './types';
import { generateId } from './lib/crypto';

export async function runAssignmentReminders(env: Env): Promise<void> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const rows = await env.DB.prepare(
    `SELECT a.id, a.user_id, a.title, a.due_date,
            p.remind_7_days, p.remind_3_days, p.remind_1_day, p.remind_due_date, p.remind_overdue
     FROM assignments a
     JOIN notification_preferences p ON p.user_id = a.user_id
     WHERE a.status != 'Completed'`
  ).all<{
    id: string;
    user_id: string;
    title: string;
    due_date: string;
    remind_7_days: number;
    remind_3_days: number;
    remind_1_day: number;
    remind_due_date: number;
    remind_overdue: number;
  }>();

  for (const row of rows.results) {
    const due = new Date(row.due_date + 'T00:00:00');
    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let reminderType: string | null = null;
    let title = '';
    let message = '';

    if (diffDays === 7 && row.remind_7_days) {
      reminderType = '7_days';
      title = 'Assignment Due in 7 Days';
      message = `"${row.title}" is due on ${row.due_date}.`;
    } else if (diffDays === 3 && row.remind_3_days) {
      reminderType = '3_days';
      title = 'Assignment Due in 3 Days';
      message = `"${row.title}" is due on ${row.due_date}.`;
    } else if (diffDays === 1 && row.remind_1_day) {
      reminderType = '1_day';
      title = 'Urgent: Assignment Due Tomorrow';
      message = `"${row.title}" is due tomorrow (${row.due_date}).`;
    } else if (diffDays === 0 && row.remind_due_date) {
      reminderType = 'due_date';
      title = 'Assignment Due Today';
      message = `"${row.title}" is due today!`;
    } else if (diffDays < 0 && row.remind_overdue) {
      reminderType = 'overdue';
      title = 'Overdue Assignment';
      message = `"${row.title}" was due on ${row.due_date}.`;
    }

    if (!reminderType) continue;

    try {
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO assignment_reminders (id, user_id, assignment_id, reminder_type) VALUES (?, ?, ?, ?)'
        ).bind(generateId(), row.user_id, row.id, reminderType),
        env.DB.prepare(
          `INSERT INTO notifications (id, user_id, title, message, notification_type, related_id)
           VALUES (?, ?, ?, ?, 'assignment_reminder', ?)`
        ).bind(generateId(), row.user_id, title, message, row.id),
      ]);
    } catch {
      // Unique constraint (assignment_id, reminder_type) prevents duplicate reminders
    }
  }
}
