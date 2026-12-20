-- Upgrade: Smart Class Timetable, Examination Timetable, Assignment Progress, Digital Student Locker
-- Note: Personal Finance tables are intentionally untouched.

-- 1. Extend timetable_entries for Smart Class Timetable & Class Reminders
ALTER TABLE timetable_entries ADD COLUMN course_code TEXT DEFAULT '';
ALTER TABLE timetable_entries ADD COLUMN reminder_minutes INTEGER NOT NULL DEFAULT 15;

-- 2. Extend assignments for granular progress tracking (0-100)
ALTER TABLE assignments ADD COLUMN progress INTEGER NOT NULL DEFAULT 0;
UPDATE assignments SET progress = 100 WHERE status = 'Completed';
UPDATE assignments SET progress = 50 WHERE status = 'In Progress' AND progress = 0;

-- 3. Examination Timetable & Countdown
CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  subject_id TEXT,
  subject_name TEXT NOT NULL,
  course_code TEXT DEFAULT '',
  exam_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  venue TEXT DEFAULT '',
  seat_number TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  color TEXT NOT NULL DEFAULT '#567C8B',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_exams_user_date ON exams(user_id, exam_date);

-- 4. Digital Student Locker (metadata in D1, binary files in Cloudflare R2)
CREATE TABLE IF NOT EXISTS locker_folders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Academic Documents',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_locker_folders_user ON locker_folders(user_id);

CREATE TABLE IF NOT EXISTS locker_files (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  folder_id TEXT,
  name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Academic Documents',
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  r2_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (folder_id) REFERENCES locker_folders(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_locker_files_user ON locker_files(user_id);
CREATE INDEX IF NOT EXISTS idx_locker_files_folder ON locker_files(folder_id);
