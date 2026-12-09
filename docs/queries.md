# SQL query examples

These are run against a sample database. Four players (Sam, Priya, Jordan and Mei) played the real game through the server for a few days each, so the results below are real output. Every query the app itself runs is also kept in `database/queries.sql`.

Totals in the sample database:

| users | curves | plays | attempts |
|---|---|---|---|
| 4 | 93 | 77 | 271 |

## Selecting fields

Picking only the columns needed, not `SELECT *`. The password hash and salt are left out.

```sql
SELECT username, display_name, created_at
FROM users
ORDER BY username;
```

Result:

| username | display_name | created_at |
|---|---|---|
| jordan22 | Jordan | 2026-12-09 02:44:21 |
| mei | Mei | 2026-12-09 02:45:22 |
| priya | Priya | 2026-12-09 02:44:21 |
| sam_k | Sam | 2026-12-09 02:44:20 |

## Constraints with WHERE

Today's three curves:

```sql
SELECT id, slot, type_id, a, b, c
FROM curves
WHERE play_date = '2026-12-09'
ORDER BY slot;
```

Result:

| id | slot | type_id | a | b | c |
|---|---|---|---|---|---|
| 1 | 1 | 2 | -1 | 1 | 4 |
| 2 | 2 | 10 | 4 | 5 | 2 |
| 3 | 3 | 9 | -6 | -1 | -1 |

Several conditions joined with AND: curves found with 900 or more points and no hints.

```sql
SELECT id, curve_id, attempts, hints, score
FROM plays
WHERE status = 'found' AND score >= 900 AND hints = 0
ORDER BY score DESC;
```

Result:

| id | curve_id | attempts | hints | score |
|---|---|---|---|---|
| 1 | 1 | 1 | 0 | 1000 |
| 2 | 2 | 1 | 0 | 1000 |
| 3 | 4 | 1 | 0 | 1000 |
| 4 | 5 | 1 | 0 | 1000 |
| 6 | 7 | 1 | 0 | 1000 |
| 7 | 8 | 1 | 0 | 1000 |

…and 13 more rows (19 in total).

## Table joins

INNER JOIN puts each curve's type name next to its numbers. This is how the server knows what to call each curve.

```sql
SELECT curves.slot, curve_types.name, curve_types.difficulty, curves.a, curves.b, curves.c
FROM curves
INNER JOIN curve_types ON curve_types.id = curves.type_id
WHERE curves.play_date = '2026-12-09'
ORDER BY curves.slot;
```

Result:

| slot | name | difficulty | a | b | c |
|---|---|---|---|---|---|
| 1 | Parabola | 1 | -1 | 1 | 4 |
| 2 | Bell curve | 2 | 4 | 5 | 2 |
| 3 | Slanted hyperbola | 3 | -6 | -1 | -1 |

Four tables joined: who found the hard curves, and how well.

```sql
SELECT users.display_name, curves.play_date, curves.slot, curve_types.name AS type, plays.attempts, plays.score
FROM plays
INNER JOIN users ON users.id = plays.user_id
INNER JOIN curves ON curves.id = plays.curve_id
INNER JOIN curve_types ON curve_types.id = curves.type_id
WHERE plays.status = 'found' AND curves.slot = 3
ORDER BY plays.score DESC;
```

Result:

| display_name | play_date | slot | type | attempts | score |
|---|---|---|---|---|---|
| Sam | 2026-12-07 | 3 | Exponential | 1 | 980 |
| Priya | 2026-12-04 | 3 | S-curve | 3 | 510 |
| Priya | 2026-12-07 | 3 | Exponential | 5 | 450 |
| Jordan | 2026-12-04 | 3 | S-curve | 5 | 210 |
| Mei | 2026-12-04 | 3 | S-curve | 5 | 180 |
| Jordan | 2026-12-07 | 3 | Exponential | 5 | 120 |

…and 1 more rows (7 in total).

A LEFT JOIN keeps curves that don't have an extra type. Those get NULL instead of being dropped. The server uses the same idea to show names like "V shape + straight line".

```sql
SELECT curves.play_date, curves.slot, curve_types.name, extras.name AS added
FROM curves
INNER JOIN curve_types ON curve_types.id = curves.type_id
LEFT JOIN curve_types AS extras ON extras.id = curves.extra_type_id
ORDER BY curves.play_date DESC, curves.slot;
```

Result:

| play_date | slot | name | added |
|---|---|---|---|
| 2026-12-09 | 1 | Parabola | NULL |
| 2026-12-09 | 2 | Bell curve | NULL |
| 2026-12-09 | 3 | Slanted hyperbola | NULL |
| 2026-12-08 | 1 | Straight line | NULL |
| 2026-12-08 | 2 | S-curve | NULL |
| 2026-12-08 | 3 | Slanted hyperbola | NULL |

…and 87 more rows (93 in total).

## GROUP BY

Points for each player. This is the kind of query a leaderboard would use.

```sql
SELECT users.display_name,
       COUNT(*) AS played,
       SUM(plays.status = 'found') AS found,
       SUM(plays.score) AS points,
       ROUND(AVG(plays.attempts), 1) AS average_attempts
FROM plays
INNER JOIN users ON users.id = plays.user_id
WHERE plays.status != 'playing'
GROUP BY users.id
ORDER BY points DESC;
```

Result:

| display_name | played | found | points | average_attempts |
|---|---|---|---|---|
| Priya | 16 | 14 | 11970 | 2.4 |
| Sam | 13 | 11 | 11660 | 1.6 |
| Jordan | 20 | 16 | 9960 | 4.2 |
| Mei | 24 | 18 | 8650 | 4.9 |

Priya's results for each difficulty. This is the "By difficulty" table on the Stats page.

```sql
SELECT curves.slot,
       COUNT(*) AS played,
       SUM(plays.status = 'found') AS found,
       ROUND(AVG(plays.score)) AS average_score,
       ROUND(AVG(plays.attempts), 1) AS average_attempts
FROM plays
INNER JOIN curves ON curves.id = plays.curve_id
WHERE plays.user_id = 2 AND plays.status != 'playing'
GROUP BY curves.slot
ORDER BY curves.slot;
```

Result:

| slot | played | found | average_score | average_attempts |
|---|---|---|---|---|
| 1 | 6 | 6 | 998 | 1 |
| 2 | 6 | 6 | 775 | 2.5 |
| 3 | 4 | 2 | 333 | 4.5 |

Priya's best days, adding up the three curves on each date. This is the "Best day" note on Stats.

```sql
SELECT curves.play_date AS date, SUM(plays.score) AS points
FROM plays
INNER JOIN curves ON curves.id = plays.curve_id
WHERE plays.user_id = 2 AND plays.status != 'playing'
GROUP BY curves.play_date
ORDER BY points DESC
LIMIT 3;
```

Result:

| date | points |
|---|---|
| 2026-12-07 | 2400 |
| 2026-12-04 | 2270 |
| 2026-12-06 | 1990 |

## GROUP BY with HAVING

Average score for each type of curve, only counting types played at least 3 times. The Stats page uses HAVING the same way, so types you've never played don't show up.

```sql
SELECT curve_types.name,
       COUNT(plays.id) AS played,
       ROUND(AVG(plays.score)) AS average_score,
       MAX(plays.score) AS best_score
FROM curve_types
INNER JOIN curves ON curves.type_id = curve_types.id
INNER JOIN plays ON plays.curve_id = curves.id
WHERE plays.status != 'playing'
GROUP BY curve_types.id
HAVING COUNT(plays.id) >= 3
ORDER BY average_score DESC;
```

Result:

| name | played | average_score | best_score |
|---|---|---|---|
| Parabola | 4 | 873 | 1000 |
| Straight line | 19 | 821 | 1000 |
| V shape | 7 | 740 | 1000 |
| Wave | 7 | 713 | 1000 |
| Bell curve | 8 | 674 | 1000 |
| S-curve | 7 | 509 | 1000 |
| Exponential | 5 | 396 | 980 |
| Slanted hyperbola | 6 | 107 | 400 |

…and 2 more rows (10 in total).

## Adding, changing and removing rows

Starting a curve adds a row to `plays` (`src/server.js`):

```sql
INSERT INTO plays (user_id, curve_id) VALUES (1, 3);
```

Result: 1 row added. The new row gets the defaults from the schema.

| id | user_id | curve_id | status | attempts | hints | score |
|---|---|---|---|---|---|---|
| 78 | 1 | 3 | playing | 0 | 0 | NULL |

Finishing the curve updates that row:

```sql
UPDATE plays
SET attempts = 2, status = 'found', accuracy = 91, score = 810, finished_at = CURRENT_TIMESTAMP
WHERE user_id = 1 AND curve_id = 3;
```

Result: 1 row changed.

| id | status | attempts | accuracy | score |
|---|---|---|---|---|
| 78 | found | 2 | 91 | 810 |

Logging out deletes the session (`src/auth.js` deletes it by its token; this example deletes all of one user's sessions):

```sql
DELETE FROM sessions WHERE user_id = 1;
```

Result: 1 row deleted. There were 4 sessions before and 3 after.

## The CHECK rules stopping bad data

```sql
UPDATE plays SET score = 5000 WHERE id = 1;
```

Result: `SQLITE_CONSTRAINT: CHECK constraint failed: score BETWEEN 0 AND 1000`

```sql
INSERT INTO users (username, display_name, password_hash, password_salt) VALUES ('ab', 'x', '0', '0');
```

Result: `SQLITE_CONSTRAINT: CHECK constraint failed: length(username) BETWEEN 3 AND 20`

## From SQL to JSON for the front end

The server never builds SQL out of what the browser sends. Values go in as `?` placeholders, and the History sort order comes from a fixed list. The rows that come back are turned into JSON and sent to the page:

1. `all(sql, values)` in `src/db.js` runs the query and returns the rows as JavaScript objects.
2. The route in `src/server.js` maps each row to the fields the page needs, adding the formula and type name.
3. `response.json(...)` turns the list into JSON.
4. In the browser, `request()` in `public/app.js` reads the JSON and fills in the History table.

For example, `GET /api/history?sort=best&slot=2` for Priya (6 curves; the first two shown, without the MathML version of each formula):

```json
[
  {
    "date": "2026-12-07",
    "slot": 2,
    "typeName": "Wave",
    "formula": "y = 5\\sin\\left(\\frac{\\pi x}{4}\\right) + 3",
    "status": "found",
    "attempts": 1,
    "hints": 0,
    "accuracy": 95,
    "score": 950
  },
  {
    "date": "2026-12-06",
    "slot": 2,
    "typeName": "V shape + straight line",
    "formula": "y = -\\frac{3}{2}\\left|x + 2\\right| + 5 + \\frac{1}{2}x",
    "status": "found",
    "attempts": 1,
    "hints": 0,
    "accuracy": 86,
    "score": 860
  }
]
```
