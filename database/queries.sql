-- Close Enough: every query the app runs.
-- They are commented out so this file is a record, not something that runs by itself.
-- To try one, copy it into sqlite3 (sqlite3 data/app.db) and swap the example values for your own.
-- In the app every value is passed as a ? placeholder, never pasted into the SQL text,
-- so a username like  '; DROP TABLE users; --  is treated as plain text.
-- The tables themselves are made in database/schema.sql.


-- =====================================================================
-- 0. Earlier versions of the tables (from the Git history of schema.sql)
-- =====================================================================

-- Version 1 (12 Nov, commit 03c27f7). The first idea: a "machine" you typed whole numbers into,
-- and you worked out its rule from what came out. One machine a day.
-- CREATE TABLE IF NOT EXISTS families (
--   id INTEGER PRIMARY KEY,
--   name TEXT NOT NULL UNIQUE CHECK (length(name) BETWEEN 3 AND 20),
--   formula TEXT NOT NULL CHECK (length(formula) BETWEEN 3 AND 40),
--   description TEXT NOT NULL CHECK (length(description) BETWEEN 10 AND 200)
-- );
-- CREATE TABLE IF NOT EXISTS machines (
--   id INTEGER PRIMARY KEY,
--   play_date TEXT NOT NULL UNIQUE CHECK (length(play_date) = 10),
--   family_id INTEGER NOT NULL,
--   a INTEGER NOT NULL CHECK (a BETWEEN -9 AND 9 AND a != 0),
--   b INTEGER NOT NULL CHECK (b BETWEEN -20 AND 20),
--   c INTEGER NOT NULL DEFAULT 0 CHECK (c BETWEEN -20 AND 20),
--   difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
--   FOREIGN KEY (family_id) REFERENCES families(id)
-- );
-- INSERT OR IGNORE INTO families (id, name, formula, description) VALUES
--   (1, 'Straight line', 'a × x + b', 'Multiplies the input by one number, then adds another. ...'),
--   (2, 'Curve', 'a × x² + b × x + c', 'Uses the input squared, so outputs bend into a U shape ...'),
--   (3, 'Remainder', '(a × x + b) mod c', 'Works something out, then keeps only the remainder ...');

-- Version 2 (12 Nov, commit 7a8e5ea). The game changed to drawing the curve. Still one curve a day,
-- and b and c were narrowed to -9..9 so curves stay on the -10..10 graph.
-- CREATE TABLE IF NOT EXISTS machines (
--   id INTEGER PRIMARY KEY,
--   play_date TEXT NOT NULL UNIQUE CHECK (length(play_date) = 10),
--   family_id INTEGER NOT NULL,
--   a INTEGER NOT NULL CHECK (a BETWEEN -9 AND 9 AND a != 0),
--   b INTEGER NOT NULL CHECK (b BETWEEN -9 AND 9),
--   c INTEGER NOT NULL CHECK (c BETWEEN -9 AND 9),
--   FOREIGN KEY (family_id) REFERENCES families(id)
-- );

-- Version 3 (18 Nov, commit c748605). Three curves a day. UNIQUE moved from play_date alone
-- to (play_date, slot), and the difficulty column became the slot. This is the shape the table has now;
-- the extra_ columns for curves made of two kinds were added on 25 Nov (commit 9f6b541).

-- Version 4 (25 Nov, commit a43db84). Accounts: users, sessions, plays and goes were added.
-- These are the tables in schema.sql now.


-- =====================================================================
-- 1. Setting up the database (src/db.js)
-- =====================================================================

-- Turn on foreign keys for this connection (SQLite has them off by default).
-- PRAGMA foreign_keys = ON;

-- Read which version of the tables this database has, so old ones can be upgraded.
-- PRAGMA user_version;

-- Remove the old game tables when the version is out of date (accounts are kept).
-- DROP TABLE IF EXISTS goes; DROP TABLE IF EXISTS plays; DROP TABLE IF EXISTS machines; DROP TABLE IF EXISTS families;

-- Record the new version once schema.sql has run.
-- PRAGMA user_version = 9;


-- =====================================================================
-- 2. Accounts (src/server.js, src/auth.js)
-- =====================================================================

-- Sign up: check the username is free.  (POST /api/signup)
-- SELECT id FROM users WHERE username = 'sam';

-- Sign up: make the account. The password is never stored, only its scrypt hash and salt.
-- INSERT INTO users (username, display_name, password_hash, password_salt)
-- VALUES ('sam', 'Sam', '<128 hex characters>', '<32 hex characters>');

-- Log in: find the account so the password can be checked against its hash.  (POST /api/login)
-- SELECT * FROM users WHERE username = 'sam';

-- Log in: clear out sessions that have run out.
-- DELETE FROM sessions WHERE expires_at <= datetime('now');

-- Log in / sign up: start a 30 day session. The token is 64 random hex characters.
-- INSERT INTO sessions (token, user_id, expires_at)
-- VALUES ('<64 hex characters>', 1, datetime('now', '+30 days'));

-- Every request: find who owns the session cookie, if it hasn't run out.  (auth.loadUser)
-- SELECT users.id, users.username, users.display_name, users.created_at
-- FROM sessions
-- INNER JOIN users ON users.id = sessions.user_id
-- WHERE sessions.token = '<64 hex characters>' AND sessions.expires_at > datetime('now');

-- Log out: end the session.  (POST /api/logout)
-- DELETE FROM sessions WHERE token = '<64 hex characters>';


-- =====================================================================
-- 3. The daily curves (src/rules.js)
-- =====================================================================

-- Make a day's three curves. OR IGNORE means running it twice for the same day does nothing,
-- because UNIQUE (play_date, slot) stops a second copy.
-- INSERT OR IGNORE INTO machines
--   (play_date, slot, family_id, a, b, c, extra_family_id, extra_a, extra_b, extra_c)
-- VALUES ('2026-12-12', 1, 2, 2, 3, -4, NULL, NULL, NULL, NULL);

-- Load a day's curves with the names of their kinds. The second family is a LEFT JOIN
-- because most curves don't have an extra part added on.  (GET /api/today, /api/day/:date)
-- SELECT machines.*, families.name AS family_name, families.description AS family_description,
--   families.difficulty, extras.name AS extra_name
-- FROM machines
-- INNER JOIN families ON families.id = machines.family_id
-- LEFT JOIN families AS extras ON extras.id = machines.extra_family_id
-- WHERE machines.play_date = '2026-12-12'
-- ORDER BY machines.slot;

-- Load one curve, only if its day has already arrived (so no one can peek at tomorrow).
-- SELECT machines.*, families.name AS family_name, families.description AS family_description,
--   families.difficulty, extras.name AS extra_name
-- FROM machines
-- INNER JOIN families ON families.id = machines.family_id
-- LEFT JOIN families AS extras ON extras.id = machines.extra_family_id
-- WHERE machines.id = 91 AND machines.play_date <= '2026-12-12';

-- Endless mode: the kinds of curve, to name a randomly made one.
-- SELECT id, name, description FROM families;

-- The list of kinds of curve.  (GET /api/families)
-- SELECT id, name, difficulty, description FROM families ORDER BY id;


-- =====================================================================
-- 4. Playing (src/server.js)
-- =====================================================================

-- Find a player's play of one curve.
-- SELECT * FROM plays WHERE user_id = 1 AND machine_id = 91;

-- Before starting curve 3, check curves 1 and 2 of the same day are finished.
-- A LEFT JOIN keeps curves the player hasn't touched (plays.id IS NULL).
-- SELECT machines.slot
-- FROM machines
-- LEFT JOIN plays ON plays.machine_id = machines.id AND plays.user_id = 1
-- WHERE machines.play_date = '2026-12-12' AND machines.slot < 3
--   AND (plays.id IS NULL OR plays.status = 'playing');

-- Start playing a curve. UNIQUE (user_id, machine_id) means a double click can't make two.
-- INSERT OR IGNORE INTO plays (user_id, machine_id) VALUES (1, 91);

-- Save an attempt. The drawing is stored as JSON text.  (POST /api/machines/:id/go)
-- INSERT INTO goes (play_id, number, drawing, accuracy)
-- VALUES (12, 1, '[[[-10,4.2],[-9.8,4.1]]]', 62);

-- Count the attempt when the curve isn't finished yet.
-- UPDATE plays SET goes = 2 WHERE id = 12;

-- Finish the curve: record the result and score.
-- UPDATE plays
-- SET goes = 2, status = 'solved', accuracy = 91, score = 810, finished_at = CURRENT_TIMESTAMP
-- WHERE id = 12;

-- Use a hint.  (POST /api/machines/:id/hint)
-- UPDATE plays SET hints = 1 WHERE id = 12;

-- After a reload, get back the latest drawing so it can be shown again.
-- SELECT drawing FROM goes WHERE play_id = 12 ORDER BY number DESC LIMIT 1;


-- =====================================================================
-- 5. Past days, history and stats (src/server.js)
-- =====================================================================

-- Past days page: how many curves were finished, and the points, for each day.  (GET /api/days)
-- SELECT machines.play_date AS date, COUNT(*) AS finished, SUM(plays.score) AS points
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing' AND machines.play_date >= '2026-11-12'
-- GROUP BY machines.play_date;

-- History page with every filter switched on.  (GET /api/history)
-- The app only adds the lines for the filters the player picked, and the ORDER BY
-- comes from a fixed list (newest, oldest, best, worst, goes), never from what was typed.
-- SELECT machines.play_date, machines.slot,
--        machines.family_id, machines.a, machines.b, machines.c,
--        machines.extra_family_id, machines.extra_a, machines.extra_b, machines.extra_c,
--        families.name AS family_name, extras.name AS extra_name,
--        plays.status, plays.goes, plays.hints, plays.accuracy, plays.score
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- INNER JOIN families ON families.id = machines.family_id
-- LEFT JOIN families AS extras ON extras.id = machines.extra_family_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing'
--   AND machines.slot = 2
--   AND (machines.family_id = 5 OR machines.extra_family_id = 5)
--   AND plays.status = 'solved'
-- ORDER BY plays.score DESC, machines.play_date DESC
-- LIMIT 200;

-- Stats page: totals across everything a player has finished.  (GET /api/stats)
-- SUM(plays.status = 'solved') works because a comparison is 1 when true and 0 when false.
-- SELECT COUNT(*) AS played,
--        COALESCE(SUM(plays.status = 'solved'), 0) AS found,
--        COALESCE(SUM(plays.score), 0) AS points,
--        ROUND(AVG(plays.score)) AS average_score,
--        MAX(plays.score) AS best_score,
--        ROUND(AVG(plays.goes), 1) AS average_goes,
--        COALESCE(SUM(plays.hints), 0) AS hints,
--        COUNT(DISTINCT machines.play_date) AS days
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing';

-- Stats page: the best day.
-- SELECT machines.play_date AS date, SUM(plays.score) AS points
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing'
-- GROUP BY machines.play_date
-- ORDER BY points DESC, machines.play_date DESC
-- LIMIT 1;

-- Stats page: results for easy, medium and hard.
-- SELECT machines.slot,
--        COUNT(*) AS played,
--        SUM(plays.status = 'solved') AS found,
--        ROUND(AVG(plays.score)) AS average_score,
--        ROUND(AVG(plays.goes), 1) AS average_goes
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing'
-- GROUP BY machines.slot
-- ORDER BY machines.slot;

-- Stats page: results for each kind of curve, best first.
-- SELECT families.name,
--        COUNT(plays.id) AS played,
--        SUM(plays.status = 'solved') AS found,
--        ROUND(AVG(plays.score)) AS average_score,
--        MAX(plays.score) AS best_score
-- FROM families
-- INNER JOIN machines ON machines.family_id = families.id
-- INNER JOIN plays ON plays.machine_id = machines.id
-- WHERE plays.user_id = 1 AND plays.status != 'playing'
-- GROUP BY families.id
-- HAVING COUNT(plays.id) > 0
-- ORDER BY average_score DESC;

-- Stats page: days finished on time, newest first, for working out streaks.
-- SELECT DISTINCT machines.play_date AS date
-- FROM plays
-- INNER JOIN machines ON machines.id = plays.machine_id
-- WHERE plays.user_id = 1 AND plays.status != 'playing'
--   AND date(plays.finished_at, 'localtime') <= date(machines.play_date, '+1 day')
-- ORDER BY machines.play_date DESC;
