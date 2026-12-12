# Algorithms and IPO tables

## IPO table for each API route

Every route is in `src/server.js`. "Logged in" means the request has a valid `session` cookie (checked by `auth.loadUser`).

| Route | Input | Process | Output |
|---|---|---|---|
| `POST /api/signup` | `username`, `displayName`, `password` (JSON) | Trim and lowercase the username, then check it matches `^[a-z0-9_]{3,20}$`. Check the password is 8–100 characters. Check the username is free. Make a random salt and hash the password with scrypt. `INSERT` the user. Start a session. | `201 { id }` plus a session cookie, or `400` / `409` with a message |
| `POST /api/login` | `username`, `password` | Find the user. Hash the given password with their salt and compare in constant time. Delete expired sessions. Start a session. | `{ id }` plus a cookie, or `401 "Wrong username or password."` |
| `POST /api/logout` | session cookie | Delete the session row and clear the cookie | `204` |
| `GET /api/me` | session cookie | Look up the session's user | `{ user }` or `{ user: null }` |
| `GET /api/today` | session cookie (optional) | Make today's three curves if they aren't saved yet (`INSERT OR IGNORE`). For each one, work out how many pieces it has, the ink allowed, and where it leaves the graph. For a logged-in player, add their saved attempts and hints. | `{ date, settings…, curves: [...] }`, with no formulas, so the answer can't be read |
| `GET /api/day/:date` | date in the URL | Check the date is today or one of the last 30 days, then the same as `/api/today` | Same shape, or `404` |
| `GET /api/days` | session cookie (optional) | List the last 30 dates. For a logged-in player, `GROUP BY` date to get the curves finished and points for each day. | `{ days: [{ date, finished, points }] }` |
| `GET /api/endless` | `slot` (optional, 1–3) | Pick a random seed and make a curve from it. The id `r<seed>s<slot>` lets the server make the same curve again when the drawing comes in. | One curve, same shape as above |
| `POST /api/machines/:id/go` | curve id, `drawing` (list of strokes of `[x, y]` points) | Check the drawing's shape, size and numbers. Thin out points closer than 0.04 apart. Find the curve. Check stroke count and ink used. Check earlier curves of the day are finished. Mark the drawing. Save the attempt. If found or out of attempts, finish the play and work out the score. | `{ accuracy, solved, finished, levels, nudges, … }`, plus the formula and score once finished |
| `POST /api/machines/:id/hint` | curve id | Check hints remain. Increase `plays.hints`. | Hint 1: `{ shape }` (the kind of curve in words). Hints 2–3: `{ dot }` (a point on the curve). |
| `GET /api/families` | none | `SELECT` all kinds of curve | List of `{ id, name, difficulty, description }` |
| `GET /api/history` | `slot`, `family`, `status`, `sort` (query string, all optional) | Must be logged in. Add a `WHERE` line for each filter that's valid. Pick `ORDER BY` from a fixed list. Join four tables. Add formulas. | List of finished curves, up to 200 |
| `GET /api/stats` | session cookie | Must be logged in. Run five `SELECT`s (totals, best day, by difficulty, by kind, days for streaks). Count streaks. | `{ totals, bestDay, streak, byDifficulty, byFamily }` |

## Query options on the History page

The History page lets a player filter and sort their results. The options are built so that what the player chooses can never change the SQL itself.

| Option | Values the server accepts | SQL it adds | Anything else |
|---|---|---|---|
| Difficulty | `1`, `2`, `3` | `AND machines.slot = ?` | Ignored (shows all) |
| Type of curve | any whole number | `AND (machines.family_id = ? OR machines.extra_family_id = ?)` | Ignored |
| Result | `solved`, `failed` | `AND plays.status = ?` | Ignored |
| Order | `newest`, `oldest`, `best`, `worst`, `goes` | `ORDER BY` text looked up in a fixed object | Falls back to `newest` |

```
BEGIN history(request)
  conditions ← ["plays.user_id = ?", "plays.status != 'playing'"]
  values     ← [logged in user's id]
  IF request.slot is 1, 2 or 3 THEN
    add "machines.slot = ?" to conditions, add slot to values
  ENDIF
  IF request.family is a whole number THEN
    add "(machines.family_id = ? OR machines.extra_family_id = ?)" to conditions
    add family to values twice
  ENDIF
  IF request.status is "solved" or "failed" THEN
    add "plays.status = ?" to conditions, add status to values
  ENDIF
  orderBy ← sortOptions[request.sort], or sortOptions["newest"] if there isn't one
  rows ← run the history SELECT with "WHERE " + conditions joined by " AND ", "ORDER BY " + orderBy, and values
  RETURN rows with formulas added
END history
```

`ORDER BY` can't use a `?` placeholder, so it's the one part of the SQL built from text. Because the text comes from `sortOptions` and never from the request, someone sending `sort=score; DROP TABLE users` just gets the newest-first order.

## Marking a drawing

`judge(strokes, machine)` in `src/rules.js` decides how close a drawing is. It measures two things and averages them:

- **Precision:** how much of the ink is near the curve. This stops a player scribbling everywhere.
- **Coverage:** how much of the curve has ink near it. This stops a player drawing one perfect short line.

Each distance is put into one of five levels using the bands `0.6`, `1.25`, `1.9` and `2.6` graph units. Level 0 is spot on and level 4 is way off. These levels are the colours the player sees on their line.

```
BEGIN judge(strokes, machine)
  whole  ← the curve worked out across the graph, split into pieces at vertical asymptotes
  walls  ← the x values of vertical asymptotes

  inkLength ← 0, inkOnCurve ← 0
  FOR each stroke
    FOR each point after the first
      length ← distance from the previous point
      IF the stroke crossed an asymptote here THEN level ← worst
      ELSE level ← levelFor(distance from the point to the nearest part of the curve)
      inkLength  ← inkLength + length
      inkOnCurve ← inkOnCurve + length × (1 − level ÷ 4)
      IF level ≥ 3 and it's been at least 1.5 units since the last arrow THEN
        add an arrow pointing from the point towards the curve
      ENDIF
    NEXT point
  NEXT stroke

  curvePoints ← 0, covered ← 0
  FOR each point on the visible part of the curve (every 0.1 across)
    level   ← levelFor(distance to the nearest ink going the same way)
    curvePoints ← curvePoints + 1
    covered ← covered + (1 − level ÷ 4)
    IF level is the worst THEN mark this column as missed
  NEXT point

  precision ← inkOnCurve ÷ inkLength      (0 if no ink)
  coverage  ← covered ÷ curvePoints       (0 if no curve)
  accuracy  ← round((precision + coverage) ÷ 2 × 100)

  solved      ← accuracy ≥ 85
  closeEnough ← accuracy is 30–84 AND the drawing is the right shape moved or stretched a little
  RETURN accuracy, solved, closeEnough, the levels, the arrows and the missed columns
END judge
```

`closeEnough` tries the drawing against copies of the curve moved by up to 2 units and resized by up to 15%. If one of them matches well, the shape was right but in the wrong place. That only counts as found on the last attempt. Earlier, the player is told they have the right shape and can keep trying.

## Scoring

```
BEGIN scoreFor(accuracy, goes, hints)
  score ← accuracy × 10 − 100 × (goes − 1) − 150 × hints
  RETURN the larger of 0 and round(score)
END scoreFor
```

| Accuracy | Attempts | Hints | Score |
|---|---|---|---|
| 100% | 1 | 0 | 1000 |
| 100% | 2 | 1 | 750 (the example in the [storyboard](storyboard.md)) |
| 91% | 3 | 0 | 710 |
| 52% | 5 | 2 | 0 (it can't go below 0) |

## Making each day's curves

Every player must get the same curves on the same day, without the server storing them in advance. The date is turned into a number, which seeds a pseudo-random number generator:

```
BEGIN makeMachine(date, slot)
  seed ← dayNumber(date) × 7919 + slot × 104729     (7919 and 104729 are primes, so slots don't clash)
  next ← numberMaker(seed)                           (a linear congruential generator)
  pick the kind of curve from the recipes for this slot using next
  REPEAT
    pick a, b and c in that kind's ranges using next
  UNTIL at least half the curve is on the graph and it doesn't stop short
  RETURN the curve
END makeMachine
```

The same date always gives the same curve. The result is saved in `machines` with `INSERT OR IGNORE`, so it's only stored once. Endless mode uses a random seed instead, and puts it in the curve's id.

## Checking a drawing before marking

`validDrawing` runs before anything else touches the drawing. The request comes from the browser, so it can't be trusted.

```
BEGIN validDrawing(strokes)
  IF strokes isn't a list, or is empty, or has more than 10 strokes THEN RETURN false
  points ← 0
  FOR each stroke
    IF stroke isn't a list or has fewer than 2 points THEN RETURN false
    points ← points + number of points in stroke
    FOR each point
      IF point isn't a pair of numbers each between −10 and 10 THEN RETURN false
    NEXT point
  NEXT stroke
  RETURN points ≤ 3000
END validDrawing
```

Express also refuses any request body over 100 KB before it reaches this function.
