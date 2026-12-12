# Database map

The database is SQLite, stored in one file: `data/app.db`. The tables are created by [`database/schema.sql`](../database/schema.sql) when the server starts.

## Entity relationship diagram

```mermaid
erDiagram
  users ||--o{ sessions : "is logged in with"
  users ||--o{ plays : "makes"
  families ||--o{ machines : "is the kind of"
  families |o--o{ machines : "is the extra part of"
  machines ||--o{ plays : "is played in"
  plays ||--o{ goes : "is made of"

  users {
    INTEGER id PK
    TEXT username UK "3 to 20 characters"
    TEXT display_name "1 to 30 characters"
    TEXT password_hash "exactly 128 hex characters"
    TEXT password_salt "exactly 32 hex characters"
    TEXT created_at "defaults to now"
  }
  sessions {
    TEXT token PK "exactly 64 hex characters"
    INTEGER user_id FK
    TEXT expires_at
  }
  families {
    INTEGER id PK
    TEXT name UK "3 to 30 characters"
    INTEGER difficulty "1 to 3"
    TEXT description "10 to 200 characters"
  }
  machines {
    INTEGER id PK
    TEXT play_date "YYYY-MM-DD"
    INTEGER slot "1 easy, 2 medium, 3 hard"
    INTEGER family_id FK
    INTEGER a "-9 to 9, not 0"
    INTEGER b "-9 to 9"
    INTEGER c "-9 to 9"
    INTEGER extra_family_id FK "NULL if no extra part"
    INTEGER extra_a
    INTEGER extra_b
    INTEGER extra_c
  }
  plays {
    INTEGER id PK
    INTEGER user_id FK
    INTEGER machine_id FK
    TEXT status "playing, solved or failed"
    INTEGER goes "0 to 5"
    INTEGER hints "0 to 3"
    INTEGER accuracy "0 to 100"
    INTEGER score "0 to 1000"
    TEXT started_at
    TEXT finished_at
  }
  goes {
    INTEGER id PK
    INTEGER play_id FK
    INTEGER number "1 to 5"
    TEXT drawing "JSON, 10 to 100000 characters"
    INTEGER accuracy "0 to 100"
    TEXT created_at
  }
```

A "machine" is one hidden curve: the rule inside the machine that the player has to work out. A "go" is one drawing attempt.

## The tables

### users
One row for each account.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | SQLite numbers each new row automatically |
| username | TEXT | NOT NULL, UNIQUE, 3–20 characters | Used to log in, so no two accounts can share one. The server also only allows `a–z`, `0–9` and `_`. |
| display_name | TEXT | NOT NULL, 1–30 characters after trimming | Shown in the menu. Can't be only spaces. |
| password_hash | TEXT | NOT NULL, exactly 128 characters | The scrypt hash of the password as hex. The real password is never stored. |
| password_salt | TEXT | NOT NULL, exactly 32 characters | 16 random bytes as hex, different for every account, so two users with the same password get different hashes |
| created_at | TEXT | NOT NULL, defaults to `CURRENT_TIMESTAMP` | Shown on the account page |

### sessions
One row for each logged-in browser.

| Field | Type | Rules | Why |
|---|---|---|---|
| token | TEXT | PRIMARY KEY, exactly 64 characters | 32 random bytes as hex. The browser keeps this in an `httpOnly` cookie, so JavaScript can't read it. |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users, ON DELETE CASCADE | If an account is deleted, its sessions go too |
| expires_at | TEXT | NOT NULL | 30 days after logging in. Expired sessions are ignored and cleared out at the next login. |

### families
The 14 kinds of curve. The rows are inserted by `schema.sql` and never change while the app runs.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | Matches the constants in `rules.js` (1 = straight line … 14 = tangent) |
| name | TEXT | NOT NULL, UNIQUE, 3–30 characters | Shown in hints, results and history |
| difficulty | INTEGER | NOT NULL, 1–3 | Which slot the kind usually appears in |
| description | TEXT | NOT NULL, 10–200 characters | The first hint describes the shape in words |

### machines
Three rows for each day, one for each difficulty.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | |
| play_date | TEXT | NOT NULL, exactly 10 characters | `YYYY-MM-DD`. This format sorts correctly as text and works with SQLite's `date()` function. |
| slot | INTEGER | NOT NULL, 1–3 | Easy, medium or hard |
| family_id | INTEGER | NOT NULL, FOREIGN KEY → families | The main kind of curve |
| a, b, c | INTEGER | NOT NULL, –9 to 9 (and `a` can't be 0) | The numbers in the formula. If `a` were 0 most curves would turn into a flat line. |
| extra_family_id | INTEGER | FOREIGN KEY → families, can be NULL | Some hard curves are two kinds added together, like a hyperbola plus a straight line |
| extra_a, extra_b, extra_c | INTEGER | Same ranges, can be NULL | Numbers for the extra part |

`UNIQUE (play_date, slot)` means a day can never get two easy curves. Curves are made with `INSERT OR IGNORE`, so running it twice for the same day changes nothing.

### plays
One row for each player on each curve.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users, ON DELETE CASCADE | |
| machine_id | INTEGER | NOT NULL, FOREIGN KEY → machines | |
| status | TEXT | `'playing'`, `'solved'` or `'failed'` | SQLite has no ENUM type, so a CHECK does the same job |
| goes | INTEGER | 0–5, default 0 | Five attempts per curve |
| hints | INTEGER | 0–3, default 0 | Three hints per curve |
| accuracy | INTEGER | 0–100, NULL until finished | |
| score | INTEGER | 0–1000, NULL until finished | |
| started_at, finished_at | TEXT | | `finished_at` is used to work out streaks |

`UNIQUE (user_id, machine_id)` means a player has only one play of each curve. A double click can't start two.

### goes
One row for each drawing a logged-in player sends.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | |
| play_id | INTEGER | NOT NULL, FOREIGN KEY → plays, ON DELETE CASCADE | |
| number | INTEGER | 1–5, `UNIQUE (play_id, number)` | Attempt 1, 2, 3… with no repeats |
| drawing | TEXT | 10–100000 characters | The strokes as JSON, like `[[[x, y], [x, y], …], …]`. Kept so the last drawing comes back after a reload. |
| accuracy | INTEGER | 0–100 | |
| created_at | TEXT | defaults to now | |

## Choices

**Normalisation.** Each fact is stored once. Curve names live in `families` only. `machines` and `plays` point to them by id and get the name with a join when it's needed. The score in `plays` is the one value that could be worked out from other columns. It's stored anyway, because the stats page adds up thousands of scores and reading a number is cheaper than redoing the marking each time.

**Constraints in the database, not just the server.** The server checks everything before it writes. The `CHECK`, `UNIQUE` and `FOREIGN KEY` rules are a second line of defence: if the server has a bug, bad data still can't get in. [queries.md](queries.md#the-constraints-stopping-bad-data) shows each one refusing bad data.

**`PRAGMA foreign_keys = ON`.** SQLite ignores foreign keys unless this is turned on for each connection, so `db.js` does it as soon as the database opens.

**ON DELETE CASCADE.** Deleting a user removes their sessions, plays and goes, so nothing is left pointing at a user that doesn't exist. `machines` and `families` don't cascade. Deleting a kind of curve that has been played should fail, not quietly wipe out players' results.

**Indexes.** `schema.sql` makes four indexes: `machines(family_id)`, `sessions(user_id)`, `plays(user_id)` and `goes(play_id)`. The [volume test](testing.md#volume-test) found that two of them change nothing. SQLite already makes an index for each `UNIQUE` rule, and `UNIQUE (user_id, machine_id)` starts with `user_id`, so it already makes finding a player's plays fast. In the same way, `UNIQUE (play_id, number)` covers finding a play's goes. `EXPLAIN QUERY PLAN` uses the automatic index whether or not `idx_plays_user` exists.

**Dates as TEXT.** SQLite has no date type. `YYYY-MM-DD` text sorts in date order, works with `BETWEEN`, and works with `date()` and `datetime()`.

## Upgrading older databases

`db.js` stores a version number in `PRAGMA user_version`. When `schema.sql` changes in a way that old tables can't handle, the number goes up (it's 9 now). On the next start the game tables are dropped and made again. `users` and `sessions` are left alone, so accounts survive an upgrade.
