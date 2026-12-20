import { Hono } from 'hono';
import { Env, AppVariables } from '../types';
import { requireAuth } from '../lib/auth';
import { generateId } from '../lib/crypto';

const timetable = new Hono<{ Bindings: Env; Variables: AppVariables }>();
timetable.use('*', requireAuth);

const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface ExtractedEntry {
  subject_name: string;
  course_code: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  location: string;
  lecturer: string;
}

function normalizeTime(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace('.', ':');
  const match = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (!match) return '';
  let hours = parseInt(match[1], 10);
  const mins = match[2];
  const meridiem = match[3];
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  if (hours > 23 || parseInt(mins, 10) > 59) return '';
  return `${String(hours).padStart(2, '0')}:${mins}`;
}

function parseTimetableText(text: string): ExtractedEntry[] {
  const results: ExtractedEntry[] = [];
  const dayRegex = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|isnin|selasa|rabu|khamis|jumaat|sabtu|ahad)\b/i;
  const dayMap: Record<string, string> = {
    monday: 'Monday', mon: 'Monday', isnin: 'Monday',
    tuesday: 'Tuesday', tue: 'Tuesday', tues: 'Tuesday', selasa: 'Tuesday',
    wednesday: 'Wednesday', wed: 'Wednesday', rabu: 'Wednesday',
    thursday: 'Thursday', thu: 'Thursday', thur: 'Thursday', thurs: 'Thursday', khamis: 'Thursday',
    friday: 'Friday', fri: 'Friday', jumaat: 'Friday',
    saturday: 'Saturday', sat: 'Saturday', sabtu: 'Saturday',
    sunday: 'Sunday', sun: 'Sunday', ahad: 'Sunday',
  };
  const timeRangeRegex = /(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)\s*[-–to]+\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)/i;
  const codeRegex = /\b([A-Z]{2,5}\s*-?\s*\d{3,4}[A-Z]?)\b/;

  const lines = text
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4);

  for (const line of lines) {
    // Support simple CSV: Subject,Code,Day,Start,End,Location,Lecturer
    const csvParts = line.split(',').map((p) => p.trim());
    if (csvParts.length >= 5) {
      const maybeDay = dayMap[csvParts[2].toLowerCase()];
      const s = normalizeTime(csvParts[3]);
      const e = normalizeTime(csvParts[4]);
      if (maybeDay && s && e && csvParts[0] && csvParts[0].toLowerCase() !== 'subject') {
        results.push({
          subject_name: csvParts[0],
          course_code: csvParts[1] || '',
          day_of_week: maybeDay,
          start_time: s,
          end_time: e,
          location: csvParts[5] || '',
          lecturer: csvParts[6] || '',
        });
        continue;
      }
    }

    const dayMatch = line.match(dayRegex);
    const timeMatch = line.match(timeRangeRegex);
    if (!dayMatch || !timeMatch) continue;

    const dayOfWeek = dayMap[dayMatch[1].toLowerCase()] || 'Monday';
    const startTime = normalizeTime(timeMatch[1]);
    const endTime = normalizeTime(timeMatch[2]);
    if (!startTime || !endTime || startTime >= endTime) continue;

    const codeMatch = line.match(codeRegex);
    const courseCode = codeMatch ? codeMatch[1].replace(/\s+/g, '') : '';

    let remainder = line
      .replace(dayMatch[0], ' ')
      .replace(timeMatch[0], ' ');
    if (codeMatch) remainder = remainder.replace(codeMatch[0], ' ');

    const segments = remainder
      .split(/\s*[|·]\s*|\s{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);

    results.push({
      subject_name: segments[0] || courseCode || 'Untitled Class',
      course_code: courseCode,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      location: segments[1] || '',
      lecturer: segments[2] || '',
    });
  }

  return results;
}

timetable.get('/', async (c) => {
  const user = c.get('user');
  const rows = await c.env.DB.prepare(
    `SELECT * FROM timetable_entries WHERE user_id = ?
     ORDER BY CASE day_of_week
       WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
       WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 ELSE 7
     END, start_time ASC`
  )
    .bind(user.id)
    .all();

  return c.json({ entries: rows.results });
});

timetable.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    course_code?: string;
    day_of_week?: string;
    start_time?: string;
    end_time?: string;
    location?: string;
    lecturer?: string;
    color?: string;
    reminder_minutes?: number;
  }>();

  const subjectName = (body.subject_name ?? '').trim();
  const day = body.day_of_week ?? '';
  const start = body.start_time ?? '';
  const end = body.end_time ?? '';

  if (!subjectName || !VALID_DAYS.includes(day) || !start || !end) {
    return c.json({ error: 'Subject, valid day, start time, and end time are required.' }, 400);
  }
  if (start >= end) {
    return c.json({ error: 'End time must be after start time.' }, 400);
  }

  const overlap = await c.env.DB.prepare(
    `SELECT id, subject_name, start_time, end_time FROM timetable_entries
     WHERE user_id = ? AND day_of_week = ? AND NOT (end_time <= ? OR start_time >= ?)`
  )
    .bind(user.id, day, start, end)
    .first<{ id: string; subject_name: string; start_time: string; end_time: string }>();

  const reminderMinutes = [0, 5, 10, 15, 30].includes(Number(body.reminder_minutes))
    ? Number(body.reminder_minutes)
    : 15;

  const id = generateId();
  await c.env.DB.prepare(
    `INSERT INTO timetable_entries (id, user_id, subject_id, subject_name, course_code, day_of_week, start_time, end_time, location, lecturer, color, reminder_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      body.subject_id || null,
      subjectName,
      (body.course_code ?? '').trim(),
      day,
      start,
      end,
      (body.location ?? '').trim(),
      (body.lecturer ?? '').trim(),
      (body.color ?? '#567C8B').trim(),
      reminderMinutes
    )
    .run();

  return c.json({
    id,
    message: 'Class schedule added',
    overlap_warning: overlap
      ? `Overlaps with ${overlap.subject_name} (${overlap.start_time}–${overlap.end_time})`
      : null,
  }, 201);
});

timetable.put('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await c.req.json<{
    subject_id?: string | null;
    subject_name?: string;
    course_code?: string;
    day_of_week?: string;
    start_time?: string;
    end_time?: string;
    location?: string;
    lecturer?: string;
    color?: string;
    reminder_minutes?: number;
  }>();

  const subjectName = (body.subject_name ?? '').trim();
  const day = body.day_of_week ?? '';
  const start = body.start_time ?? '';
  const end = body.end_time ?? '';

  if (!subjectName || !VALID_DAYS.includes(day) || !start || !end) {
    return c.json({ error: 'Subject, valid day, start time, and end time are required.' }, 400);
  }
  if (start >= end) {
    return c.json({ error: 'End time must be after start time.' }, 400);
  }

  const reminderMinutes = [0, 5, 10, 15, 30].includes(Number(body.reminder_minutes))
    ? Number(body.reminder_minutes)
    : 15;

  const overlap = await c.env.DB.prepare(
    `SELECT id, subject_name, start_time, end_time FROM timetable_entries
     WHERE user_id = ? AND id != ? AND day_of_week = ? AND NOT (end_time <= ? OR start_time >= ?)`
  )
    .bind(user.id, id, day, start, end)
    .first<{ id: string; subject_name: string; start_time: string; end_time: string }>();

  const res = await c.env.DB.prepare(
    `UPDATE timetable_entries
     SET subject_id = ?, subject_name = ?, course_code = ?, day_of_week = ?, start_time = ?,
         end_time = ?, location = ?, lecturer = ?, color = ?, reminder_minutes = ?,
         updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.subject_id || null,
      subjectName,
      (body.course_code ?? '').trim(),
      day,
      start,
      end,
      (body.location ?? '').trim(),
      (body.lecturer ?? '').trim(),
      (body.color ?? '#567C8B').trim(),
      reminderMinutes,
      id,
      user.id
    )
    .run();

  if (res.meta.changes === 0) return c.json({ error: 'Schedule not found.' }, 404);
  return c.json({
    message: 'Class schedule updated',
    overlap_warning: overlap
      ? `Overlaps with ${overlap.subject_name} (${overlap.start_time}–${overlap.end_time})`
      : null,
  });
});

timetable.post('/bulk', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    entries?: Array<{
      subject_name?: string;
      course_code?: string;
      day_of_week?: string;
      start_time?: string;
      end_time?: string;
      location?: string;
      lecturer?: string;
      color?: string;
      reminder_minutes?: number;
    }>;
  }>();

  const entries = body.entries ?? [];
  if (!Array.isArray(entries) || entries.length === 0) {
    return c.json({ error: 'No timetable entries provided.' }, 400);
  }

  const palette = ['#567C8B', '#8B7EC8', '#3EB489', '#E68A5C', '#4DA8DA', '#E07A8B', '#E5A93C'];
  const stmts: D1PreparedStatement[] = [];
  let count = 0;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const name = (e.subject_name ?? '').trim();
    const day = e.day_of_week ?? '';
    const start = e.start_time ?? '';
    const end = e.end_time ?? '';
    if (!name || !VALID_DAYS.includes(day) || !start || !end || start >= end) continue;

    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO timetable_entries (id, user_id, subject_name, course_code, day_of_week, start_time, end_time, location, lecturer, color, reminder_minutes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        generateId(),
        user.id,
        name,
        (e.course_code ?? '').trim(),
        day,
        start,
        end,
        (e.location ?? '').trim(),
        (e.lecturer ?? '').trim(),
        (e.color ?? palette[i % palette.length]).trim(),
        [0, 5, 10, 15, 30].includes(Number(e.reminder_minutes)) ? Number(e.reminder_minutes) : 15
      )
    );
    count++;
  }

  if (stmts.length === 0) {
    return c.json({ error: 'No valid entries to import. Check subject name, day, and times.' }, 400);
  }

  await c.env.DB.batch(stmts);
  return c.json({ imported: count, message: `Imported ${count} classes.` }, 201);
});

timetable.post('/extract', async (c) => {
  const contentType = c.req.header('Content-Type') || '';
  let textToParse = '';
  let fileType = 'text';

  if (contentType.includes('multipart/form-data')) {
    const form = await c.req.formData();
    const file = form.get('file');
    const pastedText = form.get('text');

    if (typeof pastedText === 'string' && pastedText.trim()) {
      textToParse += pastedText + '\n';
    }

    if (file instanceof File) {
      const mime = file.type || '';
      const name = file.name.toLowerCase();
      if (mime.startsWith('image/')) {
        fileType = 'image';
      } else if (mime === 'application/pdf' || name.endsWith('.pdf')) {
        fileType = 'pdf';
        // Best-effort text extraction from uncompressed PDF text streams
        const buf = await file.arrayBuffer();
        const raw = new TextDecoder('latin1').decode(buf);
        const matches = raw.match(/\(([^()]{3,})\)\s*Tj/g) || [];
        const extracted = matches.map((m) => m.replace(/^\(/, '').replace(/\)\s*Tj$/, '')).join('\n');
        textToParse += extracted;
      } else {
        fileType = 'text';
        textToParse += await file.text();
      }
    }
  } else {
    const body = await c.req.json<{ text?: string }>().catch(() => ({ text: '' }));
    textToParse = body.text ?? '';
  }

  const entries = parseTimetableText(textToParse);

  let note = '';
  if (fileType === 'image' && entries.length === 0) {
    note = 'Automatic OCR for timetable images is not yet enabled on this Worker (no external AI/OCR service is configured). You can paste your timetable text below or add rows in the review table and save them all at once.';
  } else if (fileType === 'pdf' && entries.length === 0) {
    note = 'No plain text schedule rows were detected inside this PDF (it may be scanned or compressed). Please paste the schedule text or fill in the review table below.';
  } else if (entries.length === 0) {
    note = 'No schedule rows matched automatically. Try format: "Subject, CODE, Monday, 09:00, 10:30, DK1, Dr. Ali" or add rows manually below.';
  }

  return c.json({ entries, file_type: fileType, note });
});

timetable.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const res = await c.env.DB.prepare('DELETE FROM timetable_entries WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run();
  if (res.meta.changes === 0) return c.json({ error: 'Schedule not found.' }, 404);
  return c.json({ message: 'Schedule deleted' });
});

export default timetable;
