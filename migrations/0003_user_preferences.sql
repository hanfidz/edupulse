-- Persistent per-student UI & colour customisation preferences

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY,
  theme_mode TEXT NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light', 'dark')),
  accent_color TEXT NOT NULL DEFAULT '#567C8B',
  subject_colors_json TEXT NOT NULL DEFAULT '{}',
  assignment_colors_json TEXT NOT NULL DEFAULT '{}',
  finance_colors_json TEXT NOT NULL DEFAULT '{"Food":"#E68A5C","Transportation":"#4DA8DA","Study materials":"#8B7EC8","Shopping":"#E07A8B","Bills":"#E5A93C","Accommodation":"#567C8B","Savings":"#3EB489"}',
  goal_colors_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
