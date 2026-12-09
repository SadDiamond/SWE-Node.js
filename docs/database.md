# Database map

The database is SQLite, stored in `data/app.db`. The tables are created by `database/schema.sql`, and `src/db.js` upgrades older databases without losing anyone's scores.

```mermaid
erDiagram
    users ||--o{ sessions : "logs in with"
    users ||--o{ plays : "plays"
    curve_types ||--o{ curves : "type of"
    curve_types |o--o{ curves : "extra type of"
    curves ||--o{ plays : "is played in"
    plays ||--o{ attempts : "is made of"

    users {
        INTEGER id PK
        TEXT username "unique, 3 to 20 characters"
        TEXT display_name "1 to 30 characters"
        TEXT password_hash "128 hex characters"
        TEXT password_salt "32 hex characters"
        TEXT created_at
    }
    sessions {
        TEXT token PK "64 hex characters"
        INTEGER user_id FK
        TEXT expires_at
    }
    curve_types {
        INTEGER id PK
        TEXT name "unique, 3 to 30 characters"
        INTEGER difficulty "1 to 3"
        TEXT description "10 to 200 characters"
    }
    curves {
        INTEGER id PK
        TEXT play_date "YYYY-MM-DD"
        INTEGER slot "1 easy, 2 medium, 3 hard"
        INTEGER type_id FK
        INTEGER a "-9 to 9, not 0"
        INTEGER b "-9 to 9"
        INTEGER c "-9 to 9"
        INTEGER extra_type_id FK "empty unless mixed"
        INTEGER extra_a
        INTEGER extra_b
        INTEGER extra_c
        INTEGER d "1 to 9, loops only"
    }
    plays {
        INTEGER id PK
        INTEGER user_id FK
        INTEGER curve_id FK
        TEXT status "playing, found or failed"
        INTEGER attempts "0 to 5"
        INTEGER hints "0 to 3"
        INTEGER accuracy "0 to 100"
        INTEGER score "0 to 1000"
        TEXT started_at
        TEXT finished_at
    }
    attempts {
        INTEGER id PK
        INTEGER play_id FK
        INTEGER number "1 to 5"
        TEXT drawing "JSON list of strokes"
        INTEGER accuracy "0 to 100"
        TEXT created_at
    }
```

## The tables

| Table | One row is… | Notes |
|---|---|---|
| `users` | a person who signed up | The password is never stored. Only a salted scrypt hash is kept. |
| `sessions` | a browser that is logged in | The token is in an HttpOnly cookie. Deleting a user deletes their sessions. |
| `curve_types` | a type of curve, such as a parabola or a circle | 22 rows, added by `schema.sql`. |
| `curves` | one of the three curves for a day | `play_date` and `slot` together are unique, so each day has exactly one easy, one medium and one hard curve. `a`, `b`, `c` and `d` are the numbers that turn into the formula. |
| `plays` | one player playing one curve | `user_id` and `curve_id` together are unique, so each person plays each curve once. `accuracy` and `score` are filled in when the curve is finished. |
| `attempts` | one drawing at a curve | Up to 5 per play. The drawing is kept so it can be shown again after a reload. |

## Relationships

- A user has many sessions and many plays. Deleting a user deletes both (`ON DELETE CASCADE`).
- A curve type is used by many curves. A curve can also have a second, extra type when two shapes are added together.
- A curve is played by many players, but each player plays it only once.
- A play has up to five attempts. Deleting a play deletes its attempts.

## Keeping the data valid

Every column has the smallest data type that fits, and `CHECK` rules stop bad values getting in, even if a bug in the code tried to save them. For example, a score can only be 0 to 1000 and a status can only be `playing`, `found` or `failed`. Indexes on the foreign keys keep the History and Stats queries quick as the tables grow.

## Upgrading older databases

`PRAGMA user_version` stores which version a database file is at. When the server starts, `src/db.js` runs each upgrade the file hasn't had yet, in order. A brand new database is made straight from `schema.sql`.
