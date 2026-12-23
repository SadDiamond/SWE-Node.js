PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE CHECK (length(username) BETWEEN 3 AND 20),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 30),
  password_hash TEXT NOT NULL CHECK (length(password_hash) = 128),
  password_salt TEXT NOT NULL CHECK (length(password_salt) = 32),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_guest INTEGER NOT NULL DEFAULT 0 CHECK (is_guest IN (0, 1))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY CHECK (length(token) = 64),
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS curve_types (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (length(name) BETWEEN 3 AND 30),
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 10 AND 200)
);

CREATE TABLE IF NOT EXISTS curves (
  id INTEGER PRIMARY KEY,
  play_date TEXT NOT NULL CHECK (length(play_date) = 10),
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 3),
  type_id INTEGER NOT NULL,
  a INTEGER NOT NULL CHECK (a BETWEEN -9 AND 9 AND a != 0),
  b INTEGER NOT NULL CHECK (b BETWEEN -9 AND 9),
  c INTEGER NOT NULL CHECK (c BETWEEN -9 AND 9),
  extra_type_id INTEGER,
  extra_a INTEGER CHECK (extra_a BETWEEN -9 AND 9 AND extra_a != 0),
  extra_b INTEGER CHECK (extra_b BETWEEN -9 AND 9),
  extra_c INTEGER CHECK (extra_c BETWEEN -9 AND 9),
  UNIQUE (play_date, slot),
  FOREIGN KEY (type_id) REFERENCES curve_types(id),
  FOREIGN KEY (extra_type_id) REFERENCES curve_types(id)
);

CREATE TABLE IF NOT EXISTS plays (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  curve_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'playing' CHECK (status IN ('playing', 'found', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  hints INTEGER NOT NULL DEFAULT 0 CHECK (hints BETWEEN 0 AND 3),
  accuracy INTEGER CHECK (accuracy BETWEEN 0 AND 100),
  score INTEGER CHECK (score BETWEEN 0 AND 1000),
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT,
  UNIQUE (user_id, curve_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (curve_id) REFERENCES curves(id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY,
  play_id INTEGER NOT NULL,
  number INTEGER NOT NULL CHECK (number BETWEEN 1 AND 5),
  drawing TEXT NOT NULL CHECK (length(drawing) BETWEEN 10 AND 100000),
  accuracy INTEGER NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (play_id, number),
  FOREIGN KEY (play_id) REFERENCES plays(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_curves_type ON curves(type_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_plays_user ON plays(user_id);
CREATE INDEX IF NOT EXISTS idx_attempts_play ON attempts(play_id);

INSERT OR IGNORE INTO curve_types (id, name, difficulty, description) VALUES
  (1, 'Straight line', 1, 'Goes up or down by the same amount with every step across.'),
  (2, 'Parabola', 1, 'A smooth U shape, or an upside-down U, with one turning point.'),
  (3, 'V shape', 1, 'Two straight lines meeting at a sharp corner, pointing up or down.'),
  (4, 'Cubic', 2, 'A curve with one hill and one dip, heading off in opposite directions at each end.'),
  (5, 'Wave', 2, 'Rises and falls in a repeating pattern, like ripples.'),
  (6, 'Cube root', 2, 'A sideways S: steep in the middle and flattening out towards both sides.'),
  (7, 'Exponential', 2, 'Almost flat on one side, then shoots away faster and faster on the other.'),
  (8, 'Hyperbola', 3, 'Two separate pieces that hug a vertical line and a flat line without touching them.'),
  (9, 'Slanted hyperbola', 3, 'Two pieces that hug a vertical line and a sloping line.'),
  (10, 'Bell curve', 2, 'A single smooth hump, or dip, that flattens out to nothing on both sides.'),
  (11, 'S-curve', 2, 'It''s flat on one side, climbs or drops smoothly in the middle, and then attempts flat again at a new level.'),
  (12, 'Quartic', 2, 'A W shape, or an upside-down W, with two dips and a bump in between.'),
  (13, 'Inverse square', 3, 'Two pieces that both shoot up, or both shoot down, beside a vertical line.'),
  (14, 'Tangent', 3, 'Repeating S shapes, each squeezed between two vertical lines it never touches.');
