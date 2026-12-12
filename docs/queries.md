# SQL query examples

Every result below is real. Each one was copied from running the query on a sample database on 12 December 2026.

**How the sample data was made.** Five players (Sam, Priya, Leo, Mei and Jordan) signed up through the app's own `/api/signup` route. Their drawings were then sent to `/api/machines/:id/go`, the same route the site uses, so the server marked and saved every attempt as normal. Each player drew with a different level of accuracy. The result is 261 finished curves (211 found, 50 failed) and 612 saved attempts across the 31 days of curves.

Sam is user `1`, and played every curve. Jordan is user `5`, and only played on some days.

In the app, values are never pasted into SQL. They're passed as `?` placeholders (for example `WHERE plays.user_id = ?`) and SQLite fills them in, which stops SQL injection. The examples below show real values so they can be run directly. The full list of queries the app runs is in [`database/queries.sql`](../database/queries.sql).

## Selecting fields

Choosing only the columns that are needed, instead of `SELECT *`. This is how `GET /api/families` lists the kinds of curve.

```sql
SELECT id, name, difficulty FROM families;
```

| id | name | difficulty |
|---|---|---|
| 1 | Straight line | 1 |
| 2 | Parabola | 1 |
| 3 | V shape | 1 |
| 4 | Cubic | 2 |
| 5 | Wave | 2 |
| 6 | Cube root | 2 |
| 7 | Exponential | 2 |
| 8 | Hyperbola | 3 |
| 9 | Slanted hyperbola | 3 |
| 10 | Bell curve | 2 |
| 11 | S-curve | 2 |
| 12 | Quartic | 2 |

_…2 more rows (14 in total)_

## Constraints with WHERE

`WHERE` keeps only the rows that match.

The hardest kinds of curve:

```sql
SELECT name, description FROM families WHERE difficulty = 3;
```

| name | description |
|---|---|
| Hyperbola | Two separate pieces that hug a vertical line and a flat line without touching them. |
| Slanted hyperbola | Two pieces that hug a vertical line and a sloping line. |
| Inverse square | Two pieces that both shoot up, or both shoot down, beside a vertical line. |
| Tangent | Repeating S shapes, each squeezed between two vertical lines it never touches. |

`BETWEEN` for a range and `IN` for a list. Here that's the medium and hard curves for three days:

```sql
SELECT play_date, slot, family_id FROM machines
WHERE play_date BETWEEN '2026-12-08' AND '2026-12-10' AND slot IN (2, 3)
ORDER BY play_date, slot;
```

| play_date | slot | family_id |
|---|---|---|
| 2026-12-08 | 2 | 11 |
| 2026-12-08 | 3 | 8 |
| 2026-12-09 | 2 | 6 |
| 2026-12-09 | 3 | 9 |
| 2026-12-10 | 2 | 6 |
| 2026-12-10 | 3 | 8 |

`LIKE` to search text (`%` matches any characters):

```sql
SELECT username, display_name FROM users WHERE username LIKE '%e%';
```

| username | display_name |
|---|---|
| leo | Leo |
| mei | Mei |

Combining conditions with `AND`, then sorting and limiting. These are Sam's best five scores:

```sql
SELECT machines.play_date, machines.slot, plays.goes, plays.hints, plays.accuracy, plays.score
FROM plays
INNER JOIN machines ON machines.id = plays.machine_id
WHERE plays.user_id = 1 AND plays.score >= 900
ORDER BY plays.score DESC
LIMIT 5;
```

| play_date | slot | goes | hints | accuracy | score |
|---|---|---|---|---|---|
| 2026-11-12 | 1 | 1 | 0 | 100 | 1000 |
| 2026-11-12 | 2 | 1 | 0 | 100 | 1000 |
| 2026-11-13 | 1 | 1 | 0 | 100 | 1000 |
| 2026-11-14 | 1 | 1 | 0 | 100 | 1000 |
| 2026-11-14 | 2 | 1 | 0 | 100 | 1000 |

## Table joins

### INNER JOIN across four tables (with a LEFT JOIN)

This is the History page query (`GET /api/history`). A play only stores ids, so joins bring in the date from `machines` and the name of the curve from `families`. `families` is joined twice under two names: once for the main kind of curve, and again as `extras` for the extra part. The second join is a `LEFT JOIN` because most curves have no extra part. An `INNER JOIN` there would drop every curve whose `extra_family_id` is NULL.

```sql
SELECT machines.play_date, machines.slot, families.name AS family_name, extras.name AS extra_name,
       plays.status, plays.goes, plays.score
FROM plays
INNER JOIN machines ON machines.id = plays.machine_id
INNER JOIN families ON families.id = machines.family_id
LEFT JOIN families AS extras ON extras.id = machines.extra_family_id
WHERE plays.user_id = 1 AND plays.status != 'playing'
ORDER BY machines.play_date DESC, machines.slot ASC
LIMIT 6;
```

| play_date | slot | family_name | extra_name | status | goes | score |
|---|---|---|---|---|---|---|
| 2026-12-12 | 1 | V shape | NULL | solved | 1 | 850 |
| 2026-12-12 | 2 | Cubic | NULL | solved | 1 | 940 |
| 2026-12-12 | 3 | Hyperbola | NULL | failed | 5 | 350 |
| 2026-12-11 | 1 | Straight line | NULL | solved | 1 | 1000 |
| 2026-12-11 | 2 | Cubic | NULL | solved | 1 | 850 |
| 2026-12-11 | 3 | Hyperbola | V shape | failed | 5 | 410 |

The 11 December hard curve shows why the `LEFT JOIN` matters: it's a hyperbola with a V shape added on.

### LEFT JOIN to find what's missing

Every curve on four days, next to Jordan's play of it, if there is one. `LEFT JOIN` keeps curves with no matching play and fills the play's columns with NULL. The app uses this pattern (`openPlay` in `server.js`) to check the easy and medium curves are finished before the hard one can start.

```sql
SELECT machines.play_date, machines.slot, plays.id AS play_id, plays.status, plays.score
FROM machines
LEFT JOIN plays ON plays.machine_id = machines.id AND plays.user_id = 5
WHERE machines.play_date BETWEEN '2026-12-03' AND '2026-12-06'
ORDER BY machines.play_date, machines.slot;
```

| play_date | slot | play_id | status | score |
|---|---|---|---|---|
| 2026-12-03 | 1 | NULL | NULL | NULL |
| 2026-12-03 | 2 | NULL | NULL | NULL |
| 2026-12-03 | 3 | NULL | NULL | NULL |
| 2026-12-04 | 1 | 253 | solved | 800 |
| 2026-12-04 | 2 | 254 | solved | 600 |
| 2026-12-04 | 3 | 255 | failed | 260 |
| 2026-12-05 | 1 | NULL | NULL | NULL |
| 2026-12-05 | 2 | NULL | NULL | NULL |
| 2026-12-05 | 3 | NULL | NULL | NULL |
| 2026-12-06 | 1 | 256 | solved | 740 |
| 2026-12-06 | 2 | 257 | solved | 800 |
| 2026-12-06 | 3 | 258 | solved | 900 |

The user condition goes in the `ON`, not the `WHERE`. In the `WHERE`, `plays.user_id = 5` would be false for the NULL rows, and they would disappear.

### Joining four tables through their keys

Every attempt anyone made at today's hard curve. The query follows the keys `goes → plays → users` and `plays → machines`.

```sql
SELECT users.display_name, plays.goes, goes.number, goes.accuracy
FROM goes
INNER JOIN plays ON plays.id = goes.play_id
INNER JOIN users ON users.id = plays.user_id
INNER JOIN machines ON machines.id = plays.machine_id
WHERE machines.play_date = '2026-12-12' AND machines.slot = 3
ORDER BY users.display_name, goes.number;
```

| display_name | goes | number | accuracy |
|---|---|---|---|
| Jordan | 5 | 1 | 0 |
| Jordan | 5 | 2 | 64 |
| Jordan | 5 | 3 | 25 |
| Jordan | 5 | 4 | 52 |
| Jordan | 5 | 5 | 52 |
| Leo | 5 | 1 | 26 |
| Leo | 5 | 2 | 27 |
| Leo | 5 | 3 | 63 |
| Leo | 5 | 4 | 75 |
| Leo | 5 | 5 | 63 |
| Mei | 5 | 1 | 40 |
| Mei | 5 | 2 | 24 |

_…13 more rows (25 in total)_

## GROUP BY

`GROUP BY` folds many rows into one row per group. Aggregate functions (`COUNT`, `SUM`, `AVG`, `MAX`) then work on each group.

### Points for each day (Past days page, `GET /api/days`)

```sql
SELECT machines.play_date AS date, COUNT(*) AS finished, SUM(plays.score) AS points
FROM plays
INNER JOIN machines ON machines.id = plays.machine_id
WHERE plays.user_id = 1 AND plays.status != 'playing' AND machines.play_date >= '2026-12-06'
GROUP BY machines.play_date;
```

| date | finished | points |
|---|---|---|
| 2026-12-06 | 3 | 2720 |
| 2026-12-07 | 3 | 2750 |
| 2026-12-08 | 3 | 2700 |
| 2026-12-09 | 3 | 2050 |
| 2026-12-10 | 3 | 2370 |
| 2026-12-11 | 3 | 2260 |
| 2026-12-12 | 3 | 2140 |

### Results by difficulty (Stats page)

`SUM(plays.status = 'solved')` counts the found curves. A comparison in SQLite is `1` when true and `0` when false, so adding them up counts the true ones.

```sql
SELECT machines.slot,
       COUNT(*) AS played,
       SUM(plays.status = 'solved') AS found,
       ROUND(AVG(plays.score)) AS average_score,
       ROUND(AVG(plays.goes), 1) AS average_goes
FROM plays
INNER JOIN machines ON machines.id = plays.machine_id
WHERE plays.user_id = 1 AND plays.status != 'playing'
GROUP BY machines.slot
ORDER BY machines.slot;
```

| slot | played | found | average_score | average_goes |
|---|---|---|---|---|
| 1 | 31 | 31 | 966 | 1 |
| 2 | 31 | 31 | 925 | 1.1 |
| 3 | 31 | 14 | 600 | 3.5 |

The difficulty levels work: Sam found every easy and medium curve, but under half of the hard ones.

### Results by kind of curve, with HAVING (Stats page)

`WHERE` filters rows before grouping, and `HAVING` filters groups after. Here `HAVING` keeps only the kinds of curve the player has actually played.

```sql
SELECT families.name,
       COUNT(plays.id) AS played,
       SUM(plays.status = 'solved') AS found,
       ROUND(AVG(plays.score)) AS average_score,
       MAX(plays.score) AS best_score
FROM families
INNER JOIN machines ON machines.family_id = families.id
INNER JOIN plays ON plays.machine_id = machines.id
WHERE plays.user_id = 1 AND plays.status != 'playing'
GROUP BY families.id
HAVING COUNT(plays.id) > 0
ORDER BY average_score DESC;
```

| name | played | found | average_score | best_score |
|---|---|---|---|---|
| Parabola | 10 | 10 | 985 | 1000 |
| Wave | 5 | 5 | 970 | 1000 |
| Straight line | 9 | 9 | 967 | 1000 |
| Cube root | 9 | 9 | 960 | 1000 |
| V shape | 15 | 15 | 941 | 1000 |
| Quartic | 2 | 2 | 925 | 1000 |
| Exponential | 7 | 7 | 913 | 1000 |
| S-curve | 12 | 12 | 901 | 1000 |
| Cubic | 2 | 2 | 895 | 940 |
| Inverse square | 2 | 1 | 600 | 850 |
| Hyperbola | 14 | 4 | 517 | 990 |
| Slanted hyperbola | 2 | 0 | 315 | 430 |

_…1 more rows (13 in total)_

### A leaderboard across all players

This one isn't in the app yet. It's an example of grouping by player, and it's how a leaderboard page could work. `HAVING` leaves out anyone with fewer than 20 curves.

```sql
SELECT users.display_name, COUNT(*) AS curves, SUM(plays.score) AS points, ROUND(AVG(plays.score)) AS average
FROM users
INNER JOIN plays ON plays.user_id = users.id
WHERE plays.status != 'playing'
GROUP BY users.id
HAVING COUNT(*) >= 20
ORDER BY points DESC;
```

| display_name | curves | points | average |
|---|---|---|---|
| Sam | 93 | 77220 | 830 |
| Priya | 60 | 46370 | 773 |
| Leo | 51 | 36730 | 720 |
| Mei | 36 | 25400 | 706 |
| Jordan | 21 | 13110 | 624 |

### Totals with no GROUP BY (Stats page)

With no `GROUP BY`, the aggregates treat every matching row as one group. `COALESCE` turns NULL into 0 for a new player who has no rows yet. `COUNT(DISTINCT …)` counts each day once.

```sql
SELECT COUNT(*) AS played,
       COALESCE(SUM(plays.status = 'solved'), 0) AS found,
       COALESCE(SUM(plays.score), 0) AS points,
       ROUND(AVG(plays.score)) AS average_score,
       MAX(plays.score) AS best_score,
       ROUND(AVG(plays.goes), 1) AS average_goes,
       COALESCE(SUM(plays.hints), 0) AS hints,
       COUNT(DISTINCT machines.play_date) AS days
FROM plays
INNER JOIN machines ON machines.id = plays.machine_id
WHERE plays.user_id = 1 AND plays.status != 'playing';
```

| played | found | points | average_score | best_score | average_goes | hints | days |
|---|---|---|---|---|---|---|---|
| 93 | 76 | 77220 | 830 | 1000 | 1.9 | 18 | 31 |

## Adding, changing and removing rows

These were run on a copy of the sample database.

```sql
INSERT INTO families (name, difficulty, description)
VALUES ('Square root', 2, 'Starts at a point and curves away, getting flatter as it goes.');
```
_1 row changed_

```sql
SELECT id, name, difficulty FROM families WHERE id > 12;
```

| id | name | difficulty |
|---|---|---|
| 13 | Inverse square | 3 |
| 14 | Tangent | 3 |
| 15 | Square root | 2 |

```sql
UPDATE families SET difficulty = 3 WHERE name = 'Square root';
```
_1 row changed_

```sql
SELECT id, name, difficulty FROM families WHERE name = 'Square root';
```

| id | name | difficulty |
|---|---|---|
| 15 | Square root | 3 |

```sql
DELETE FROM families WHERE name = 'Square root';
```
_1 row changed_

### Deleting with ON DELETE CASCADE

```sql
SELECT COUNT(*) AS plays_before FROM plays WHERE user_id = 5;
```

| plays_before |
|---|
| 21 |

```sql
DELETE FROM users WHERE username = 'jordan';
SELECT COUNT(*) AS plays_after FROM plays WHERE user_id = 5;
```

| plays_after |
|---|
| 0 |

Deleting the account also removed Jordan's 21 plays, and their attempts with them, because `plays` and `goes` are both `ON DELETE CASCADE`.

## The constraints stopping bad data

Each of these inserts was refused by SQLite itself, before the data reached the table.

| Query | What SQLite said |
|---|---|
| `INSERT INTO users (username, …) VALUES ('sam', …)` | `UNIQUE constraint failed: users.username` |
| `INSERT INTO users (username, …) VALUES ('al', …)` | `CHECK constraint failed: length(username) BETWEEN 3 AND 20` |
| `INSERT INTO users (…, password_hash, …) VALUES (…, 'password123', …)` | `CHECK constraint failed: length(password_hash) = 128` |
| `INSERT INTO plays (user_id, machine_id, goes) VALUES (1, 1, 6)` | `CHECK constraint failed: goes BETWEEN 0 AND 5` |
| `INSERT INTO plays (user_id, machine_id, status) VALUES (2, 93, 'won')` | `CHECK constraint failed: status IN ('playing', 'solved', 'failed')` |
| `INSERT INTO plays (user_id, machine_id) VALUES (99, 1)` | `FOREIGN KEY constraint failed` (there is no user 99) |
| `INSERT INTO machines (play_date, slot, …) VALUES ('2026-12-12', 1, …)` | `UNIQUE constraint failed: machines.play_date, machines.slot` |
| `INSERT INTO machines (…, a, …) VALUES (…, 0, …)` | `CHECK constraint failed: a BETWEEN -9 AND 9 AND a != 0` |

The password one is a useful safety net. If a bug ever tried to save a password as plain text, the database would refuse it.

## From SQL to JSON for the front end

The `sqlite3` package returns each row as a JavaScript object, with the column names as keys. Express's `response.json()` turns those objects into JSON text. `app.js` then gets it back with `await fetch(...).then((r) => r.json())`.

The algorithm, from `db.js` and the stats route in `server.js`:

```
BEGIN all(sql, values)
  RETURN a new Promise
    ask SQLite to run sql, with values filling the ? placeholders
    IF SQLite reports an error THEN reject with the error
    ELSE resolve with the rows (a list of objects, one per row)
END all

BEGIN GET /api/stats
  IF no one is logged in THEN send 401 "Log in to do that." and stop
  totals       ← first row of all(totals query, [user id])
  bestDay      ← first row of all(best day query, [user id]), or null
  byDifficulty ← all(difficulty query, [user id])
  byFamily     ← all(kind of curve query, [user id])
  days         ← all(days finished query, [user id])
  streak       ← countStreaks(dates from days, today)
  send JSON { totals, bestDay, streak, byDifficulty, byFamily }
END
```

The real response for Sam (`byFamily` shortened to two rows):

```json
{
  "totals": {
    "played": 93, "found": 76, "points": 77220, "average_score": 830,
    "best_score": 1000, "average_goes": 1.9, "hints": 18, "days": 31
  },
  "bestDay": { "date": "2026-11-14", "points": 3000 },
  "streak": { "current": 2, "best": 2 },
  "byDifficulty": [
    { "slot": 1, "played": 31, "found": 31, "average_score": 966, "average_goes": 1 },
    { "slot": 2, "played": 31, "found": 31, "average_score": 925, "average_goes": 1.1 },
    { "slot": 3, "played": 31, "found": 14, "average_score": 600, "average_goes": 3.5 }
  ],
  "byFamily": [
    { "name": "Parabola", "played": 10, "found": 10, "average_score": 985, "best_score": 1000 },
    { "name": "Wave", "played": 5, "found": 5, "average_score": 970, "best_score": 1000 }
  ]
}
```

Each object under `byDifficulty` is one row of the [results by difficulty](#results-by-difficulty-stats-page) query above, unchanged.

The streak is only 2, even though Sam has results for all 31 days. That's because the sample data was made all at once today. A day only counts towards a streak if it was finished on that day or the day after (`date(plays.finished_at) <= date(machines.play_date, '+1 day')`). Playing old days in the archive shouldn't build a streak.

Some routes change the rows before sending them. `/api/history` adds the formula as text and as MathML (rendered by KaTeX on the server), and leaves out the raw `a`, `b`, `c` numbers. One row as sent:

```json
{
  "date": "2026-12-06",
  "slot": 3,
  "familyName": "S-curve + straight line",
  "formula": "y = -\\frac{4}{1 + 2^{-(x + 1)}} - 2 - \\frac{1}{2}x",
  "formulaMath": "<span class=\"katex\"><math xmlns=\"http://www.w3.org/1998/Math…",
  "status": "solved",
  "goes": 1,
  "hints": 0,
  "accuracy": 100,
  "score": 1000
}
```
