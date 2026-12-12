# Close Enough

A daily puzzle about working out the rule hidden inside a machine. Each day there are three hidden curves, from easy to hard. You find each one by drawing it on a graph. Your drawing is marked as soon as you lift the pen, with colours and arrows showing how close you were, and you get five attempts and three hints for each curve.

A Year 12 Software Engineering project: a progressive web app built with Node.js, Express and SQLite.

![Finding today's easy curve](docs/storyboard/06-found.png)

## Running the project

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:6767. The database (`data/app.db`) is made the first time the server starts.

To install it as an app, open the site in Chrome or Edge and choose **Install** in the address bar, or on a phone choose **Add to Home Screen**.

## Checks

`npm test` checks the curve maths and marking.

`npm run test:browser` plays the game in a real browser, using its own throwaway database. It needs Playwright the first time:

```bash
npm install --save-dev playwright
npx playwright install chromium
```

### Requirements checklist

| Requirement | Where |
|---|---|
| A working menu with multiple pages | Six pages: Today, Past days, Endless, History, Stats, Account ([storyboard](#how-the-pages-connect)) |
| Embedded media | How-to-play video, WebM and MP4 with a poster and caption (`public/media/`, [storyboard 1](#1-how-to-play)) |
| Pages displaying data from the database | Today, Past days, History and Stats all come from SQL ([SQL query examples](#sql-query-examples)) |
| Filter or sort | History: filter by difficulty, type of curve and result, sort five ways ([storyboard 10](#10-history-filtered-and-sorted)) |
| Offline functionality | `public/sw.js` caches every page and file ([testing](#offline-and-installing-pwa)) |
| `manifest.json` for installing | `public/manifest.json`, with 192 px, 512 px, maskable and SVG icons |
| Front end processing | Drawing, marks, tabs and dark mode in `public/app.js` and `public/graph.js` |
| Back end processing | Marking, scoring and accounts in `src/` |
| SQL database | SQLite, 6 tables ([database map](#database-map)) |
| Bash script to make folders and files | `scripts/create-structure.sh`, reading `docs/folders.txt` and `docs/files.txt` |
| JavaScript that turns SQL into JSON | `src/db.js` and `src/server.js` ([explained here](#from-sql-to-json-for-the-front-end)) |
| W3C and Lighthouse testing | [W3C validation](#w3c-validation) |

## Contents

1. [Process diary](#process-diary)
2. [Storyboard](#storyboard)
3. [Directory structure](#directory-structure)
4. [Database map](#database-map)
5. [SQL query examples](#sql-query-examples)
6. [Algorithms and IPO tables](#algorithms-and-ipo-tables)
7. [Testing](#testing)
8. [Viva preparation](#viva-preparation)

Every SQL query the app runs, and every earlier version of the tables, is kept commented out in [`database/queries.sql`](database/queries.sql).

## Process diary

This diary follows the Git history. Every commit is listed under the day it was made, with what changed. Commits with short messages (like ".", "fixed bug" or "Hotfix") are explained here, from what their diffs actually changed.

Lines starting with **Notes:** are for my own reasons, problems and decisions on that day.

The project was built in an agile way: one small working version first, then a feature at a time, testing as I went and changing direction when something didn't work.

### Sprint 1: getting started (12–15 November)

#### Thursday 12 November

| Commit | What changed |
|---|---|
| `03c27f7` Let the player move around and zoom the graph | First commit: the whole project skeleton (16 files). It included the Express server, SQLite database, schema, `create-structure.sh`, `folders.txt` and `files.txt`, a graph that can be moved and zoomed, and the first `check.js` tests. |
| `9388b05` Restyled website | Rewrote `styles.css` |
| `c56eff1` Score a drawing of the curve and a guess at the type | First version of marking. The player drew the curve **and** guessed what kind it was. |
| `7e3b44b` Additional stuff to graph | More on the graph: grid and axis labels |
| `9a39d55` Graph is fixed | Fixed the graph drawing |
| `ea4399e` Restyled again | Another restyle |
| `7a8e5ea` Change the game to finding a hidden curve by drawing it | **Big change of idea.** The first version was a "machine" you typed numbers into to see what came out, and you then had to guess the rule. This turned it into a drawing game, where you find the hidden curve by drawing it. |
| `9c11351` The graph is like desmos but you can now draw on it | Drawing on the graph with the mouse |
| `372aec7` Hotfix | Removed the leftover code from the old typing game (the input box and the list of test runs), and simplified loading to one `/api/today` request |

**Notes:**

#### Saturday 14 and Sunday 15 November

| Commit | What changed |
|---|---|
| `274bed5` Styling | Cut almost 500 lines from `styles.css` |
| `a6f39b0` Wording | Changed some of the instructions |

**Notes:**

### Sprint 2: marking that feels fair (16–21 November)

#### Monday 16 November

| Commit | What changed |
|---|---|
| `c353610` marking has 5 levels now and it counts the pieces of the curve | Marking went from right/wrong to 5 levels (spot on → way off). Curves with asymptotes are split into pieces. |
| `af19320` mark the drawing as soon as u lift the pen… | No more "submit" button. The drawing is marked when the pen lifts. |
| `5cc25c7` line follows the pen properly now… | Fixed the drawn line lagging behind the pen |
| `89f3e72` check how far off the drawing is in any direction | Measured the distance to the nearest point on the curve, not just straight up or down. Before this, steep curves were marked unfairly. |
| `3d02061` count strokes by how far the pen went | A tap no longer counts as a stroke |

**Notes:**

#### Wednesday 18 November

| Commit | What changed |
|---|---|
| `c748605` store three curves a day, easy medium and hard | Added `slot` and `UNIQUE (play_date, slot)` to the `machines` table |
| `a8e13f8` mark any shape u draw and make three curves for each day | |
| `5eeb702` three curves a day on tabs and the pen can draw any shape now | Tabs for Easy, Medium and Hard |
| `dac679a` fix long drawings crashing the server | **Bug:** drawing for a long time sent so many points the server fell over. Fixed by rounding points to 2 decimal places, stopping the pen at a maximum number of points, and having the server refuse drawings that are too big. |
| `e502dc5` make the real curve and asymptotes look hand drawn | SVG filter for a pencil look |
| `be71379` give cubics a proper hill and dip | Some cubics looked almost like straight lines |
| `bbb2d58` make the wording flow better | |

**Notes:**

#### Friday 20 and Saturday 21 November

| Commit | What changed |
|---|---|
| `9ad1569` fade your last attempt when the real curve shows up | |
| `386675e` major styling rework | The notebook and graph paper look, about 700 lines of CSS |

**Notes:**

### Sprint 3: hints, scores and accounts (25–30 November)

#### Wednesday 25 November

| Commit | What changed |
|---|---|
| `92fe9c5` arrows that point you towards the curve, and starting dots | Arrows on the player's line point to where the curve is |
| `4a071ae` show the dots, edge arrows and nudge arrows on the graph | Arrows on the edges show where the curve leaves the graph |
| `0241cb9` dots are hints now and each one costs a star | |
| `a8fbe33` add a hint button under the graph | |
| `d15d9a7` score out of 1000 and play the curves in order with an end screen | The scoring formula (1000, −100 per extra attempt, −150 per hint) and the end-of-day summary |
| `653ec12` rewording | Also took out a lot of code comments, including the earlier versions of the tables that had been kept commented out in `schema.sql`. They've since been put back from the Git history into `database/queries.sql`. |
| `a43db84` ink meter, pen fix, and accounts so you can save your attempts | **Accounts.** Added the `users`, `sessions`, `plays` and `goes` tables and `auth.js` (scrypt password hashing, random session tokens, `httpOnly` cookies). The ink meter stops players scribbling over the whole graph. |
| `c2b463e` switch the port to 6767 | |
| `589ef43` account page, history and stats | Three new pages. History has filters and sorting (the "filter or sort" requirement). Stats uses `GROUP BY` queries. |
| `9f6b541` added extra kinds of curves | More families, and curves made of two kinds added together (the `extra_` columns). Added KaTeX to show formulas as real maths. |
| `870f411` more leniency | "Close enough": the right shape in slightly the wrong place still counts on the last attempt |
| `7cfba88` rewording | |
| `d0ed64b` fixed database | **Bug:** old databases from before the tables changed crashed the server. Now any version that doesn't match makes the game tables again (accounts are kept). |

**Notes:**

#### Thursday 26 and Friday 27 November

| Commit | What changed |
|---|---|
| `d04db22` gitignore | |
| `03544e5` rewording | |
| `e87261f` . | **Mistake:** this commit added `data/daily-secret`, a secret value the server used then, to Git, along with some wording changes |
| `268a84a` fixed bug | Removed `data/daily-secret` from the repository and added it to `.gitignore` so it can't happen again. (The current code no longer uses that file.) **Lesson:** check `git status` before committing, and never commit secrets. Anything committed stays in the history even after it's deleted. |
| `206c301` green lines | Graph paper changed from grey to green |

**Notes:**

#### Sunday 29 and Monday 30 November

| Commit | What changed |
|---|---|
| `118e7ed` changed some words | |
| `6525a86` Color palatte | Added `Color Palette.png` |
| `d6138cd` fixes for curves and marking | Fixed a stroke being refused as "too short" when the player had simply run out of ink. Added a test for drawing on the wrong side of an asymptote. |

**Notes:**

### Sprint 4: more to play, and the PWA (9–12 December)

#### Wednesday 9 December

| Commit | What changed |
|---|---|
| `8e31386` added NEW gamemode | **Endless mode** (`endless.html`, `/api/endless`): random curves that don't count towards stats |
| `4c9dc32` added dark mode and an archive | Dark mode (`theme.js`), the Past days page, and `browser-check.js`, which tests the site in a real browser with Playwright |

**Notes:**

#### Thursday 10 and Friday 11 December

| Commit | What changed |
|---|---|
| `ae271f7` new kinds of curves and better marking | Slanted hyperbola, bell curve, S-curve, quartic, inverse square and tangent (14 kinds in total) |
| `d8eaef0` logo and name of website | The project was called "Placeholder" until now. It became **Close Enough**, with a logo and app icons. |

**Notes:**

#### Saturday 12 December

| Commit | What changed |
|---|---|
| `6144be6` add a manifest so the site can be installed | `manifest.json` and a `<link rel="manifest">` on every page |
| `63a9aea` add a service worker so the site opens offline | `sw.js` caches every page and file. Network first, falling back to the cache. |
| `ef91491` final commit (added dark mode, how to play) | The how-to-play pop-up with a video (embedded media), Nunito font, dark mode improvements, more tests |
| _documentation commits_ | `database/queries.sql` and everything in `docs/` |

**Notes:**

### Looking back

Things I'd do differently:
- Write clearer commit messages. "." and "fixed bug" don't tell anyone what changed, and this diary had to read the diffs to explain them.
- Commit smaller pieces more often. Some commits (like `ef91491`, 25 files) do several things at once.

**Notes:**

## Storyboard

The screenshots are of the finished site. They were taken on 12 December 2026 with the [sample data](#sql-query-examples) loaded. A new player called Demo plays today's first curve, and Sam is a player who has used the site every day for a month.

### How the pages connect

Every page has the same menu: Today, Past days, Endless, History, Stats, the account link (it says "Log in", or the player's name), and the Dark mode button.

```mermaid
flowchart TD
  start([Open the site]) --> first{First visit?}
  first -- yes --> howto[How to play pop-up with video]
  first -- no --> today
  howto -- close --> today[Today: 3 curves, easy → hard]
  today -- draw --> marked[Attempt marked: coloured line and arrows]
  marked -- try again --> today
  marked -- hint --> hint[Hint: kind of curve, then dots]
  hint --> today
  marked -- found or 5 attempts --> result[Result card: score, formula]
  result -- next curve --> today
  result -- all 3 done --> summary[Today's result]

  today <--> past[Past days: last 30 days]
  past --> day[Play an old day]
  today <--> endless[Endless: random curves]
  today <--> history[History: filter and sort]
  today <--> stats[Stats]
  today <--> account[Account: sign up / log in]
  history -. needs login .-> account
  stats -. needs login .-> account
```

Guests can play everything. Logging in saves attempts to the database, and unlocks History and Stats.

### 1. How to play

![How to play pop-up](docs/storyboard/01-how-to-play.png)

On the first visit a `<dialog>` explains the game, with a short looping video of someone playing. The video is muted, has a poster image, and has a caption that describes what happens in it, so a player who can't see it still gets the information. The "How to play" button opens it again at any time. The visit is remembered in `localStorage`, so it only opens by itself once.

### 2. Account

![Account page](docs/storyboard/02-account.png)

Log in and sign up are two separate forms, one above the other. Each field has a visible `<label>`, and the username rule is written under the box before anyone gets it wrong. Errors appear in a status line that screen readers announce. Playing doesn't need an account.

### 3. Today's curves

![Today, before drawing](docs/storyboard/03-today.png)

There are three tabs, Easy, Medium and Hard, and later ones stay locked until the earlier one is finished. The arrows on the bottom edge show where the hidden curve leaves the graph, which gives the player somewhere to start. The ink bar below the graph shows how much line they can draw.

### 4. A marked attempt

![First attempt, marked](docs/storyboard/04-first-attempt.png)

The drawing is marked as soon as the pen lifts. This guess was a sloping line, but the real curve is a V pointing down, so the whole line is red and dashed (way off). The arrows show which way to move. The line uses both colour and dash style, so a colour-blind player can still read it. "Reading the graph" explains every mark. One of the five circles is filled in to show an attempt used.

### 5. Using a hint

![Hint showing the kind of curve](docs/storyboard/05-hint.png)

The first hint names the kind of curve and describes it in words. The next two put a dot on the curve. Each hint costs 150 points, and the button text says so before it's pressed.

### 6. Finding the curve

![Curve found](docs/storyboard/06-found.png)

The second attempt traced the V and scored 100% accuracy. The result card shows how the score was worked out: 1000, minus 100 for the extra attempt, minus 150 for the hint, giving 750. It also shows the kind of curve and the formula, `y = −2|x + 2|`. The real curve is drawn over the faded attempt. "Next curve" unlocks Medium.

### 7. Today's result

![End of day summary](docs/storyboard/07-end-of-day.png)

After all three curves, Sam sees the day's total and a line for each curve. Keyboard focus moves to the "Today's result" heading (the blue outline), so screen reader users hear that the day is finished. "Copy result" copies a text summary to share.

### 8. Past days

![Past days](docs/storyboard/08-past-days.png)

The last 30 days, each showing the points scored. Any day can be opened and played.

### 9. Endless

![Endless](docs/storyboard/09-endless.png)

Random curves, one after another, at any difficulty. They don't count towards points or stats, so this is for practice.

### 10. History, filtered and sorted

![History filtered to hard curves, best first](docs/storyboard/10-history.png)

Every finished curve, with four drop-downs: difficulty, type of curve, result and order. Here it's showing Sam's hard curves, highest score first. Each change sends a new request to `/api/history`, which builds the `WHERE` and `ORDER BY` (see [Algorithms](#query-options-on-the-history-page)). Formulas are proper maths (MathML), which screen readers can read out.

### 11. Stats

![Stats](docs/storyboard/11-stats.png)

Totals, streaks, best day, then a table for each difficulty and each kind of curve. Every number comes from a `GROUP BY` query in [SQL query examples](#group-by).

### 12. Dark mode

![Dark mode](docs/storyboard/12-dark-mode.png)

Dark mode follows the device setting (`prefers-color-scheme`) until the player presses the button, and their choice is then remembered on every page. `theme.js` runs in the `<head>`, so the page never flashes white before turning dark.

### 13. On a phone

![Endless on an iPhone 13](docs/storyboard/13-phone.png)

On a narrow screen the menu wraps, the two columns stack, and the graph fills the width so it's easy to draw on with a finger. Everything is sized in `rem` and percentages, so it also works when the text size is turned up.

## Directory structure

```
SWE-Node.js/
├── README.md                  All the documentation (this file)
├── package.json               Project name, npm scripts, and the three dependencies
├── package-lock.json          Exact versions of every installed package
├── .gitignore                 Keeps node_modules, the database and secrets out of Git
├── Color Palette.png          The colour palette the design is built from
│
├── src/                       Back end (runs on the server, in Node.js)
│   ├── server.js              Express app: security headers, every /api route, error handling
│   ├── db.js                  Opens SQLite, wraps its callbacks in promises, upgrades old databases
│   ├── auth.js                Password hashing (scrypt), sessions and cookies, login checks
│   └── rules.js               The game: curve maths, making each day's curves, marking, scoring
│
├── database/
│   ├── schema.sql             CREATE TABLE statements, constraints, indexes and the starting data
│   └── queries.sql            Every query the app runs, commented out as a record
│
├── public/                    Front end (sent to the browser as-is)
│   ├── index.html             Today: the three daily curves
│   ├── past.html              Past days: the last 30 days, which can still be played
│   ├── endless.html           Endless: random curves that don't count towards stats
│   ├── history.html           History: every finished curve, with filters and sorting
│   ├── stats.html             Stats: totals, streaks, and results by difficulty and kind of curve
│   ├── account.html           Sign up, log in, log out
│   ├── styles.css             All styles, including dark mode and the phone layout
│   ├── app.js                 Page logic: loads data from the API, handles drawing, shows results
│   ├── graph.js               Draws the SVG graph, curves, arrows and hint dots
│   ├── theme.js               Light and dark mode, remembered in localStorage
│   ├── sw.js                  Service worker: caches the site so it opens offline
│   ├── manifest.json          Web app manifest: name, colours, icons, standalone display
│   ├── icon.svg, icon-dark.svg               Logo for light and dark mode
│   ├── icon-192.png, icon-512.png            App icons for installing
│   ├── icon-maskable.png                     Icon Android can crop to its own shape
│   ├── apple-touch-icon.png                  Icon for iPhones and iPads
│   ├── media/
│   │   ├── how-to-play.webm, how-to-play.mp4 The how-to-play video (two formats for browser support)
│   │   └── how-to-play.png                   Poster frame shown before the video loads
│   └── fonts/                 Patrick Hand and Nunito, served locally (no outside requests), with licences
│
├── scripts/
│   ├── create-structure.sh    Bash script that makes every folder and file listed in docs/
│   ├── check.js               npm test: checks the curve maths, formulas, marking and scoring
│   ├── browser-check.js       npm run test:browser: plays the site in a real browser
│   └── icons.js               npm run icons: makes the PNG icons from icon.svg
│
├── design/                    Logo source images
├── docs/                      Files the documentation uses
│   ├── folders.txt, files.txt Lists read by create-structure.sh
│   ├── storyboard/            Screenshots for the storyboard
│   └── testing/               Screenshots for the testing results
│
└── data/                      Made when the server first starts (not in Git)
    └── app.db                 The SQLite database
```

### How the parts fit together

```mermaid
flowchart LR
  subgraph Browser
    HTML[HTML pages] --> APP[app.js]
    APP --> GRAPH[graph.js]
    SW[sw.js] -. caches .-> HTML
  end
  APP -- "fetch /api/... (JSON)" --> SERVER[server.js]
  SERVER --> AUTH[auth.js]
  SERVER --> RULES[rules.js]
  SERVER --> DB[db.js]
  RULES --> DB
  AUTH --> DB
  DB --> SQLITE[(data/app.db)]
```

1. The browser loads an HTML page, `styles.css` and `app.js` from `public/`. Express serves these as static files.
2. `app.js` asks the server for data, for example `GET /api/today`.
3. `server.js` checks who is logged in (`auth.js`), gets rows from SQLite (`db.js`), and uses `rules.js` to work things out.
4. The rows are turned into JSON and sent back. `app.js` puts them on the page and `graph.js` draws the graph.
5. `sw.js` keeps a copy of every page, style, script, font, icon and the video, so the site still opens without a connection.

Marking happens on the server, not in the browser. If the browser could see the hidden curve, a player could read the answer from the page.

### Making the folders and files

`scripts/create-structure.sh` reads `docs/folders.txt` and `docs/files.txt` and makes anything that's missing:

```bash
bash scripts/create-structure.sh
```

Each line prints `folder` or `file` followed by the path, then `Project structure is ready.` The script can run any number of times. `mkdir -p` and `[ -e "$file" ] || touch "$file"` never overwrite files that already exist.

## Database map

The database is SQLite, stored in one file: `data/app.db`. The tables are created by [`database/schema.sql`](database/schema.sql) when the server starts.

### Entity relationship diagram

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

### The tables

#### users
One row for each account.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | SQLite numbers each new row automatically |
| username | TEXT | NOT NULL, UNIQUE, 3–20 characters | Used to log in, so no two accounts can share one. The server also only allows `a–z`, `0–9` and `_`. |
| display_name | TEXT | NOT NULL, 1–30 characters after trimming | Shown in the menu. Can't be only spaces. |
| password_hash | TEXT | NOT NULL, exactly 128 characters | The scrypt hash of the password as hex. The real password is never stored. |
| password_salt | TEXT | NOT NULL, exactly 32 characters | 16 random bytes as hex, different for every account, so two users with the same password get different hashes |
| created_at | TEXT | NOT NULL, defaults to `CURRENT_TIMESTAMP` | Shown on the account page |

#### sessions
One row for each logged-in browser.

| Field | Type | Rules | Why |
|---|---|---|---|
| token | TEXT | PRIMARY KEY, exactly 64 characters | 32 random bytes as hex. The browser keeps this in an `httpOnly` cookie, so JavaScript can't read it. |
| user_id | INTEGER | NOT NULL, FOREIGN KEY → users, ON DELETE CASCADE | If an account is deleted, its sessions go too |
| expires_at | TEXT | NOT NULL | 30 days after logging in. Expired sessions are ignored and cleared out at the next login. |

#### families
The 14 kinds of curve. The rows are inserted by `schema.sql` and never change while the app runs.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | Matches the constants in `rules.js` (1 = straight line … 14 = tangent) |
| name | TEXT | NOT NULL, UNIQUE, 3–30 characters | Shown in hints, results and history |
| difficulty | INTEGER | NOT NULL, 1–3 | Which slot the kind usually appears in |
| description | TEXT | NOT NULL, 10–200 characters | The first hint describes the shape in words |

#### machines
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

#### plays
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

#### goes
One row for each drawing a logged-in player sends.

| Field | Type | Rules | Why |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY | |
| play_id | INTEGER | NOT NULL, FOREIGN KEY → plays, ON DELETE CASCADE | |
| number | INTEGER | 1–5, `UNIQUE (play_id, number)` | Attempt 1, 2, 3… with no repeats |
| drawing | TEXT | 10–100000 characters | The strokes as JSON, like `[[[x, y], [x, y], …], …]`. Kept so the last drawing comes back after a reload. |
| accuracy | INTEGER | 0–100 | |
| created_at | TEXT | defaults to now | |

### Choices

**Normalisation.** Each fact is stored once. Curve names live in `families` only. `machines` and `plays` point to them by id and get the name with a join when it's needed. The score in `plays` is the one value that could be worked out from other columns. It's stored anyway, because the stats page adds up thousands of scores and reading a number is cheaper than redoing the marking each time.

**Constraints in the database, not just the server.** The server checks everything before it writes. The `CHECK`, `UNIQUE` and `FOREIGN KEY` rules are a second line of defence: if the server has a bug, bad data still can't get in. [SQL query examples](#the-constraints-stopping-bad-data) shows each one refusing bad data.

**`PRAGMA foreign_keys = ON`.** SQLite ignores foreign keys unless this is turned on for each connection, so `db.js` does it as soon as the database opens.

**ON DELETE CASCADE.** Deleting a user removes their sessions, plays and goes, so nothing is left pointing at a user that doesn't exist. `machines` and `families` don't cascade. Deleting a kind of curve that has been played should fail, not quietly wipe out players' results.

**Indexes.** `schema.sql` makes four indexes: `machines(family_id)`, `sessions(user_id)`, `plays(user_id)` and `goes(play_id)`. The [volume test](#volume-test) found that two of them change nothing. SQLite already makes an index for each `UNIQUE` rule, and `UNIQUE (user_id, machine_id)` starts with `user_id`, so it already makes finding a player's plays fast. In the same way, `UNIQUE (play_id, number)` covers finding a play's goes. `EXPLAIN QUERY PLAN` uses the automatic index whether or not `idx_plays_user` exists.

**Dates as TEXT.** SQLite has no date type. `YYYY-MM-DD` text sorts in date order, works with `BETWEEN`, and works with `date()` and `datetime()`.

### Upgrading older databases

`db.js` stores a version number in `PRAGMA user_version`. When `schema.sql` changes in a way that old tables can't handle, the number goes up (it's 9 now). On the next start the game tables are dropped and made again. `users` and `sessions` are left alone, so accounts survive an upgrade.

## SQL query examples

Every result below is real. Each one was copied from running the query on a sample database on 12 December 2026.

**How the sample data was made.** Five players (Sam, Priya, Leo, Mei and Jordan) signed up through the app's own `/api/signup` route. Their drawings were then sent to `/api/machines/:id/go`, the same route the site uses, so the server marked and saved every attempt as normal. Each player drew with a different level of accuracy. The result is 261 finished curves (211 found, 50 failed) and 612 saved attempts across the 31 days of curves.

Sam is user `1`, and played every curve. Jordan is user `5`, and only played on some days.

In the app, values are never pasted into SQL. They're passed as `?` placeholders (for example `WHERE plays.user_id = ?`) and SQLite fills them in, which stops SQL injection. The examples below show real values so they can be run directly. The full list of queries the app runs is in [`database/queries.sql`](database/queries.sql).

### Selecting fields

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

### Constraints with WHERE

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

### Table joins

#### INNER JOIN across four tables (with a LEFT JOIN)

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

#### LEFT JOIN to find what's missing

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

#### Joining four tables through their keys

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

### GROUP BY

`GROUP BY` folds many rows into one row per group. Aggregate functions (`COUNT`, `SUM`, `AVG`, `MAX`) then work on each group.

#### Points for each day (Past days page, `GET /api/days`)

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

#### Results by difficulty (Stats page)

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

#### Results by kind of curve, with HAVING (Stats page)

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

#### A leaderboard across all players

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

#### Totals with no GROUP BY (Stats page)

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

### Adding, changing and removing rows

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

#### Deleting with ON DELETE CASCADE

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

### The constraints stopping bad data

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

### From SQL to JSON for the front end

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

## Algorithms and IPO tables

### IPO table for each API route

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

### Query options on the History page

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

### Marking a drawing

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

### Scoring

```
BEGIN scoreFor(accuracy, goes, hints)
  score ← accuracy × 10 − 100 × (goes − 1) − 150 × hints
  RETURN the larger of 0 and round(score)
END scoreFor
```

| Accuracy | Attempts | Hints | Score |
|---|---|---|---|
| 100% | 1 | 0 | 1000 |
| 100% | 2 | 1 | 750 (the example in the [storyboard](#storyboard)) |
| 91% | 3 | 0 | 710 |
| 52% | 5 | 2 | 0 (it can't go below 0) |

### Making each day's curves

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

### Checking a drawing before marking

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

## Testing

Unless a section says otherwise, everything here was run on 12 December 2026 against the code in this repository. Results are copied exactly, including the things that failed or need work.

### Summary

| Type | How | Result |
|---|---|---|
| Functional: maths and marking | `npm test` | All rule checks passed |
| Functional: in a real browser | `npm run test:browser` | 12 of 12 passed |
| Validation | 21 bad requests sent straight to the API | 21 of 21 refused with the right status and a clear message |
| Volume | 1,000 extra players, 30,261 plays, 90,612 attempts | Slowest request had a median of 13 ms |
| Accessibility: Lighthouse | 6 pages | 100 on every page |
| Accessibility: by hand | Keyboard only, reduced motion, dark mode, phone | Works, with 1 small issue (the video) |
| W3C HTML | Nu HTML Checker on all 6 pages | 0 errors, 3 warnings |
| W3C CSS | Nu CSS checker | 1 error, which is a false alarm (explained below) |
| Offline (PWA) | Service worker with the network turned off | Every page and the video load. Playing needs the server. |
| Performance: Lighthouse | 6 pages | 95–99 on five pages, **76 on Account (layout shift, still to fix)** |
| User testing | With real people | **Still to do.** See the plan at the end. |

### Functional tests

#### Maths and marking (`npm test`)

`scripts/check.js` uses Node's built-in `assert`, so it needs no testing library. It checks:

- the value of every kind of curve at known points, including the gaps at asymptotes (where the result must be `null`)
- that each formula is written correctly, e.g. a parabola with `a = 2, b = 3, c = −4` must print as `y = ½(x − 3)² − 4`
- that tracing the real curve scores high, a line far off scores low, and a line that's only a little off gets no arrows
- that the three hint dots are in different places and sit on the curve
- that the ink allowed is always enough to draw the curve, but never enough to fill the graph

```
> close-enough@0.1.0 test
> node scripts/check.js

All rule checks passed.
```

#### Playing in a real browser (`npm run test:browser`)

`scripts/browser-check.js` starts the server on its own throwaway database, then uses Playwright to drive Chromium like a player: clicking, drawing with the mouse, and reloading. It also collects any JavaScript errors on any page and fails if there are some.

```
  ok  the how to play popup opens on the first visit only
  ok  an attempt is marked and the curve is shown after the last one
  ok  running out of ink on a curve in pieces still gets the attempt marked
  ok  a past day can be opened and played
  ok  a logged in player keeps their attempts after reloading
  ok  every page loads in dark mode
  ok  the first hint says what kind of curve it is, and double-clicking only uses one
  ok  a guest keeps their attempts and hints after reloading
  ok  a second tab catches up instead of getting stuck
  ok  the right shape in the wrong place only counts on the last attempt
  ok  switching back and forth leaves nothing behind
  ok  the theme button switches modes and remembers the choice
All browser checks passed.
```

#### Test cases by hand

| # | Test | Steps | Expected | Actual | Pass |
|---|---|---|---|---|---|
| F1 | Draw the right curve | Trace the curve on Easy | "Spot on", score shown, Medium unlocks | As expected ([screenshot](docs/storyboard/06-found.png)) | ✅ |
| F2 | Draw the wrong curve | Draw a sloping line when the curve is a V | Red dashed line, arrows towards the curve, 1 attempt used | As expected ([screenshot](docs/storyboard/04-first-attempt.png)) | ✅ |
| F3 | Hints | Press Hint three times | Kind of curve, then 2 dots, −150 each, button disabled after 3 | Kind of curve shown, 2 dots, "You've used all your hints for this curve.", button disabled | ✅ |
| F4 | Out of attempts | 5 flat lines along the top of the graph | "Out of attempts", answer shown | "Out of attempts", score 0, formula shown | ✅ |
| F5 | Locked curves | Open Hard before Easy is done, as a logged-in player | Refused | `409 "Finish the earlier curves first."` | ✅ |
| F6 | Saved progress | Log in, use 1 attempt, reload | Attempt and drawing come back | As expected | ✅ |
| F7 | History filters | Difficulty = Hard, Order = Highest score | Only hard curves, best first | 31 curves, 1000 at the top ([screenshot](docs/storyboard/10-history.png)) | ✅ |
| F8 | Stats match the data | Compare the Stats page with the SQL query examples | Same numbers | 77220 points, 76 of 93 found, by difficulty 966 / 925 / 600 ([screenshot](docs/storyboard/11-stats.png)) | ✅ |
| F9 | Log out | Press Log out | Name in menu goes back to "Log in", History needs logging in | Menu says "Log in", `/api/history` gives 401 | ✅ |

### Validation tests

These requests skip the website and go straight to the API, the way someone trying to break it would. The server must never trust what the browser sends.

| Input | Status | Message |
|---|---|---|
| Sign up with username `al` (too short) | 400 | Usernames need 3 to 20 letters, numbers or underscores. |
| Sign up with username `sam!!` | 400 | Usernames need 3 to 20 letters, numbers or underscores. |
| Sign up with username `x'; DROP TABLE users; --` | 400 | Usernames need 3 to 20 letters, numbers or underscores. |
| Sign up with a 5 character password | 400 | Passwords need at least 8 characters. |
| Sign up with a 101 character password | 400 | Passwords can be up to 100 characters long. |
| Sign up as `SAM` (taken, different case) | 409 | That username is taken. |
| Log in with the wrong password | 401 | Wrong username or password. |
| Log in as a user that doesn't exist | 401 | Wrong username or password. |
| Body that isn't valid JSON | 400 | Something went wrong sending that. Try again. |
| History while logged out | 401 | Log in to do that. |
| Stats while logged out | 401 | Log in to do that. |
| A day in the future (`/api/day/2099-01-01`) | 404 | That day is not available. |
| Drawing that is the text `"hello"` | 400 | That drawing didn't come through properly. Try again. |
| Drawing with a point at (50, 50), off the graph | 400 | That drawing didn't come through properly. Try again. |
| Drawing with 11 strokes | 400 | That drawing didn't come through properly. Try again. |
| Drawing with far more ink than allowed | 400 | That drawing used more ink than you have. |
| Guest claiming to be on attempt 9 | 400 | That attempt didn't work. Try reloading the page. |
| Guest asking for hint 4 | 400 | You've used all your hints for this curve. |
| Drawing for a curve that doesn't exist | 404 | We couldn't find that curve. |
| Request body over 100 KB | 413 | That drawing has too much detail. Try a simpler line. |
| An API route that doesn't exist | 404 | We couldn't find that page. |

Wrong password and unknown user deliberately give the same message, so nobody can use the login form to find out which usernames exist. `passwordMatches` also hashes a password even when the user doesn't exist, so both cases take the same time.

The database refuses bad data too, even if the server let it through. See [SQL query examples](#the-constraints-stopping-bad-data).

#### Security headers

Every response has these headers:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```

The session cookie is set with `HttpOnly; SameSite=Lax`, so JavaScript can't read it and other sites can't send it with their requests:

```
Set-Cookie: session=<64 hex characters>; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax
```

### Volume test

A copy of the sample database was filled with 1,000 extra players, each with 30 finished curves and 1 to 5 attempts. That came to 1,005 users, 30,261 plays and 90,612 attempts, an 11 MB database. Each request was then timed 20 times as Sam, the player with the most results.

| Request | Median | Slowest |
|---|---|---|
| `GET /api/today` | 13.1 ms | 31.9 ms |
| `GET /api/days` | 1.0 ms | 1.9 ms |
| `GET /api/history` | 4.2 ms | 7.9 ms |
| `GET /api/history?slot=3&sort=best` | 2.0 ms | 2.7 ms |
| `GET /api/stats` (5 queries) | 1.7 ms | 2.0 ms |

`/api/today` is the slowest because it works out each curve's shape across the graph (pieces, ink and edge arrows), not because of the database.

#### Do the indexes help?

The totals query from the stats page was timed 200 times with and without `idx_plays_user` and `idx_goes_play`:

| | With the indexes | Without |
|---|---|---|
| Stats totals query | 0.087 ms | 0.090 ms |
| Latest drawing for a play | 0.077 ms | 0.071 ms |
| `EXPLAIN QUERY PLAN` | `SEARCH plays USING INDEX idx_plays_user (user_id=?)` | `SEARCH plays USING INDEX sqlite_autoindex_plays_1 (user_id=?)` |

There was no difference. Without its own index, SQLite used `sqlite_autoindex_plays_1`, the index it makes automatically for `UNIQUE (user_id, machine_id)`. Because that index starts with `user_id`, it already makes finding one player's plays fast. Either way it's a `SEARCH` through an index, not a `SCAN` of all 30,261 rows. `UNIQUE (play_id, number)` covers `goes` in the same way. The two indexes could be removed without slowing anything down.

### Accessibility

#### Lighthouse

Lighthouse 13.8 in headless Chromium, default (phone) settings, logged out:

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Today (`/`) | 95 | 100 | 100 | 100 |
| Endless | 99 | 100 | 100 | 100 |
| Past days | 97 | 100 | 100 | 100 |
| History | 99 | 100 | 100 | 100 |
| Stats | 99 | 100 | 100 | 100 |
| Account | **76** | 100 | 100 | 100 |

**Issue found: layout shift on the Account page.** The Account page scored 76 for performance because of a Cumulative Layout Shift of 0.876 (good is under 0.1). The log in forms and the logged-in card both start `hidden`, and `app.js` only shows one after `/api/me` answers. When it does, everything below, including the footer, jumps down. A fix would be to show the log in forms by default and only swap them for the account card if the player turns out to be logged in. Then a guest, the most common case, would see no jump.

#### What's built in

| Feature | Where | Who it helps |
|---|---|---|
| "Skip to content" link, the first thing Tab reaches | every page | Keyboard and screen reader users skip the menu |
| One `<h1>` per page, then `<h2>`s in order | every page | Screen reader users navigate by heading |
| `<nav aria-label="Main navigation">` and `aria-current="page"` | menu | Screen readers announce the menu and which page is open |
| Drawing with the keyboard: Tab to the graph, arrow keys move the pen, Space puts it down and lifts it | `app.js` | People who can't use a mouse or touch screen |
| The graph has `role="img"`, a label, and `aria-describedby` pointing at the keyboard help | `index.html`, `endless.html` | Screen readers explain what the graph is and how to use it |
| Marks shown by colour **and** line style (close = solid, far off = dashed) | `graph.js` | Colour-blind players |
| `role="status" aria-live="polite"` on result and error messages | every form and the game | Screen readers read out the result without moving focus |
| Focus moves to the "Today's result" heading at the end of the day | `app.js` | Screen reader users know the day is over |
| `role="progressbar"` on the ink meter | game pages | Screen readers can tell how much ink is left |
| Visible focus outline (3 px) on everything with `:focus-visible` | `styles.css` | Keyboard users can see where they are |
| Every input has a `<label>`, and the username rule is shown before typing | `account.html` | Everyone, especially screen reader users |
| Formulas as MathML (from KaTeX), not images | history, results | Screen readers can read maths |
| Video has a caption describing what happens, is muted, and has a poster | how to play | Deaf players and people who can't see the video |
| Video doesn't play and animations are skipped with `prefers-reduced-motion` | `app.js`, `styles.css` | People who get motion sickness or are distracted by motion |
| Dark mode follows the device, and the choice is remembered | `theme.js` | Light sensitivity, night use |
| Text and spacing in `rem`, layout stacks on narrow screens | `styles.css` | People who zoom or use large text, phone users |
| Fonts served from the site itself | `public/fonts` | Works offline and doesn't send visitors' details to a font company |
| `lang="en"` on every page | every page | Screen readers use the right pronunciation |

#### Checked by hand

| Test | Result |
|---|---|
| Tab through Endless from the top | Skip link → logo → Today → Past days → Endless → History → Stats → Log in → Dark mode → How to play → Any → Easy → Medium… A logical order, and the focus outline is visible each time. |
| Draw with only the keyboard | Focus the graph, Space, Right arrow ×30, Space. The line was marked: "22% Trace over the green bits and fix the rest." |
| Turn on reduced motion | The how-to-play video stays paused on its poster image |
| Dark mode on every page | Works. The browser test checks every page's background really changes. |
| iPhone 13 size | Menu wraps, columns stack, graph fills the width ([screenshot](docs/storyboard/13-phone.png)) |

**Small issue found:** with reduced motion turned on, the video never plays and there are no controls to start it. Adding the `controls` attribute to the `<video>` would let those players choose to watch it.

### W3C validation

The [Nu HTML Checker](https://validator.w3.org/nu/) is the W3C validator. It was run locally with the `vnu-jar` package (version 26.12.12) on all six pages.

**HTML: 0 errors, 3 warnings.**

```
Warning: Empty heading.   account.html
Warning: Empty heading.   endless.html
Warning: Empty heading.   index.html
Document checking completed. No errors found.
```

The empty headings are the result card headings (like `<h2 id="result-heading"></h2>`). `app.js` fills them in with "Spot on in 2 attempts" and so on when a curve is finished. They're hidden until then, so nobody ever meets an empty heading.

**CSS: 1 error.**

```
Error: CSS: "vector-effect": Property "vector-effect" doesn't exist.   styles.css
```

`vector-effect: non-scaling-stroke` is a real property from the SVG 2 specification. It keeps the drawn lines the same thickness when the graph is resized, and every current browser supports it. The CSS checker just doesn't know about SVG properties, so this error can be ignored.

### Offline and installing (PWA)

The manifest gives the name, colours, `"display": "standalone"` and four icons (192 px, 512 px, a maskable icon for Android, and an SVG). On the first visit, `sw.js` caches 24 files: every page, the CSS, the JavaScript, the fonts, the icons, the manifest and the video.

The test loaded the site, waited for the service worker, then turned the network off, the same as ticking "Offline" in DevTools → Network.

| Page | Loads offline? | What it shows |
|---|---|---|
| Today | ✅ 200 | The menu and "You're offline, and this needs a connection to the server." ([screenshot](docs/testing/offline-today.png)) |
| Endless | ✅ 200 | The same message ([screenshot](docs/testing/offline-endless.png)) |
| Past days, History, Stats, Account | ✅ 200 | Page and menu, with the offline message |
| `how-to-play.mp4` | ✅ 200 | The video plays from the cache |

`sw.js` tries the network first and saves a fresh copy of every file it gets, falling back to the cache when there's no connection. This means a player always gets the newest version when they're online. Requests to `/api/` are never cached, so scores and history are never out of date.

**Limitation:** offline, the site opens and explains why it can't continue, but a curve can't be played. The hidden curve and the marking stay on the server on purpose, so the answer can't be read from the browser. A future version could let Endless work offline, because Endless curves don't count towards anything and so don't need to be kept secret.

### User testing (plan)

This needs real people and hasn't been done yet. Fill in the tables after each session.

#### How to run a session
1. Use a phone and a laptop. Clear the site's data first so the how-to-play pop-up appears.
2. Give each tester the tasks one at a time. Don't help unless they're stuck for over a minute.
3. Write down what they do and say, and time each task.
4. Ask the questions afterwards.

Try to include at least one person who uses a screen reader or the keyboard only, and one who doesn't usually play games.

#### Tasks
1. Work out what the game wants you to do.
2. Find today's easy curve.
3. Use a hint.
4. Make an account and log in.
5. Find your worst score on the History page.
6. Turn on dark mode.
7. Play a curve from last week.

#### Results

| Tester | Device | Task | Done? | Time | What happened / what they said |
|---|---|---|---|---|---|
| | | | | | |
| | | | | | |
| | | | | | |

#### Questions to ask afterwards
- What was confusing?
- Did the colours and arrows make sense?
- Was there anything you expected to be able to do but couldn't?
- How hard did the hard curve feel?
- Would you come back tomorrow? Why or why not?

#### What I changed after user testing

| Feedback | Change | Commit |
|---|---|---|
| | | |

## Viva preparation

These are likely questions, each with a short answer that points at the real code. The answers are starting points. Put them in your own words before the presentation.

### UI and UX

**Who is the app for, and how did that shape the design?**
Students who know some graphs and want a short daily challenge. Three curves a day, easy to hard, take a few minutes. The notebook and graph paper look matches the maths topic and makes it feel less like a test. Feedback appears the moment the pen lifts, so there's never a "submit and wait" step.

**How does a new player learn to play?**
The how-to-play pop-up opens by itself on the first visit only (remembered in `localStorage`). It has a short video and four numbered steps. "Reading the graph" beside the board explains every mark. The easy curve comes first and the harder tabs stay locked, so difficulty ramps up.

**How does the app give feedback?**
Each part of the drawing is coloured from green (spot on) to red (way off). Arrows on the line point towards the curve, and the score appears straight away. The result card breaks the score down (1000, −100 for each extra attempt, −150 for each hint), so the player can see why they got it. See [storyboard 4–6](#4-a-marked-attempt).

**How did you stop the game being too easy or too frustrating?**
Ink is limited, so a player can't scribble over the whole graph. Hints cost points but stop a player being stuck. "Close enough" means the right shape slightly out of place still counts, but only on the last attempt. Marking averages precision (is the ink near the curve?) and coverage (is the curve near ink?), so neither scribbling nor one short perfect line works. See [Algorithms](#marking-a-drawing).

**How does the layout change on a phone?**
CSS media queries stack the two columns, the menu wraps, and the graph fills the width so it's easy to draw on with a finger. Sizes are in `rem` so text zoom works. See [storyboard 13](#13-on-a-phone).

**What would you change after user testing?**
_(Fill in once the user testing in [Testing](#user-testing-plan) is done.)_

### Accessibility and inclusivity

**How can someone who can't use a mouse play a drawing game?**
They tab to the graph, move the pen with the arrow keys, and press Space to put it down and lift it (`app.js`, the `keydown` handler on the graph). The graph's `aria-describedby` points to these instructions. Tested: a keyboard-only line was marked 22%.

**What about colour-blind players?**
The marks never rely on colour alone. The close levels are solid lines that get thinner as they get further off, and the far-off levels are dashed (`stroke-dasharray` in `styles.css`). The arrows show which way to move.

**How do screen reader users know what happened?**
Results and errors go into a `role="status" aria-live="polite"` element, which is read out. At the end of the day, focus moves to the "Today's result" heading. Formulas are MathML, not pictures, so they can be read out.

**How did you test accessibility?**
Lighthouse scored 100 for accessibility on all six pages, and the W3C validator found 0 HTML errors. By hand, I tabbed through every page, drew with only the keyboard, and tried reduced motion, dark mode and phone size. See [Testing](#accessibility).

**Did testing find any problems?**
Yes. With reduced motion on, the video never plays and has no controls, so those players can't choose to watch it. The fix is to add the `controls` attribute. Also, the Account page jumps when it loads (layout shift 0.876), because the forms are hidden until the server says whether you're logged in.

**What else is inclusive about it?**
Dark mode follows the device setting. Animations and the video stop with `prefers-reduced-motion`. Fonts are served from the site itself, so no visitor data goes to a font company and they work offline. Playing never needs an account.

### Progressive web app

**What makes it a PWA?**
`manifest.json` (name, colours, `"display": "standalone"`, icons including a maskable one) means it can be installed. `sw.js` (a service worker) caches the site, so it opens offline. It's served over the same code for every device.

**Explain your manifest.**
`name` and `short_name` appear under the icon. `start_url: "/"` opens Today. `display: "standalone"` hides the browser bar so it feels like an app. `background_color` is shown while it loads, and `theme_color` colours the phone's status bar. The 192 and 512 px icons are the sizes Android needs. The maskable icon has padding so Android can crop it to a circle or squircle.

**How does your service worker cache things?**
When it installs, it caches 24 files (pages, CSS, JS, fonts, icons, video). For each request it tries the network first and saves a fresh copy. If the network fails, it uses the cache. It never caches `/api/`, so scores are never stale. When the cache name changes (`close-enough-v2`), the `activate` step deletes old caches.

**Why network first and not cache first?**
Cache first would be faster, but a player could be stuck on an old version after an update. Network first always gives the newest version online, and still works offline.

**What works offline?**
Every page opens and explains that it needs a connection. The game itself needs the server, because the hidden curve and the marking are kept on the server on purpose. Otherwise the answer could be read from the browser. A future version could let Endless work offline, because those curves don't count towards anything.

### Front end and back end

**What runs in the browser, and what runs on the server?**
Browser: drawing, showing marks, tabs, dark mode, and turning JSON into the page (`app.js`, `graph.js`). Server: making curves, marking, scoring, accounts, and every database query (`server.js`, `rules.js`, `auth.js`).

**Why is the marking done on the server?**
Anything in the browser can be read or changed by the player. If the curve's formula were sent to the browser, the answer could be found in DevTools, and a player could also fake their score. The server only sends the curve's shape hints (edge arrows, ink allowed), never the formula, until the curve is finished.

**How does data get from the database to the page?**
`db.js` wraps SQLite's callback in a Promise. The rows come back as JavaScript objects, and Express's `response.json()` turns them into JSON. `app.js` calls `fetch`, then `.json()`, then puts the values into the page with `textContent`. See [SQL query examples](#from-sql-to-json-for-the-front-end).

**Why Node.js, Express and SQLite?**
Node.js and SQLite were required. Express is the most common Node web framework: routing, JSON parsing and static files take a few lines. SQLite is one file with no separate server, so it's easy to set up and back up, and it's plenty fast for this (see the volume test). There are only three dependencies: `express`, `sqlite3` and `katex`.

### Database

**Explain your tables and how they link.**
`users` 1→many `plays`. `machines` (one hidden curve) 1→many `plays`. `plays` 1→many `goes` (attempts). `families` (kind of curve) 1→many `machines`. `users` 1→many `sessions`. See the [diagram](#database-map).

**Why did you choose those data types and lengths?**
SQLite has `INTEGER`, `REAL`, `TEXT` and `BLOB`. Lengths and ranges are set with `CHECK`: usernames 3–20 characters, `goes` 0–5, the hash exactly 128 hex characters. Dates are `TEXT` in `YYYY-MM-DD` because that sorts correctly and works with `date()`. Status is `TEXT` with `CHECK (status IN (...))` because SQLite has no ENUM.

**Why put constraints in the database if the server already checks?**
Defence in depth. If the server has a bug, the database still refuses bad data. [SQL query examples](#the-constraints-stopping-bad-data) shows each one working.

**What's the difference between WHERE and HAVING?**
`WHERE` filters rows before grouping. `HAVING` filters groups after `GROUP BY`. The Stats page uses `HAVING COUNT(plays.id) > 0` to only show kinds of curve that have been played.

**When did you use a LEFT JOIN and why?**
For the extra part of a curve (most curves have none), and to find curves a player hasn't played. An `INNER JOIN` would drop the rows with no match.

**Did your indexes help?**
The volume test showed two of them didn't. `UNIQUE (user_id, machine_id)` already makes an index starting with `user_id`, so SQLite used that one either way. It's a good example of measuring before optimising. See [Testing](#do-the-indexes-help).

### Security

**How are passwords stored?**
They aren't. `auth.js` makes a random 16-byte salt for each user and stores `scrypt(password, salt)`. scrypt is deliberately slow and memory-hungry, so guessing passwords takes far longer. Logins compare with `crypto.timingSafeEqual`, so how long the check takes gives nothing away.

**How do you stop SQL injection?**
Every value is a `?` placeholder, so SQLite treats it as data, never as SQL. The only SQL built from text is `ORDER BY`, and that text comes from a fixed list in the code, never from the request. Tested: the username `x'; DROP TABLE users; --` was just refused as invalid.

**How do you stop cross-site scripting (XSS)?**
`app.js` puts text on the page with `textContent`, so any HTML in a name shows as plain text. The one `innerHTML` (`mathNode`) is for formulas, which the server builds with KaTeX from the curve's numbers. They never contain anything a user typed. The Content-Security-Policy header only allows scripts from the site itself, so even an injected `<script>` wouldn't run.

**How do sessions work?**
On login the server makes 32 random bytes as a token, stores it in `sessions` with an expiry 30 days away, and sends it as a cookie. The cookie is `HttpOnly` (JavaScript can't read it, so XSS can't steal it) and `SameSite=Lax` (other sites can't send it with their requests). Logging out deletes the row.

**What other security measures are there?**
Request bodies are limited to 100 KB. Drawings are checked for shape, size and range. Players can't play a future day or skip ahead to the hard curve. Wrong username and wrong password give the same message. The headers `X-Frame-Options: DENY` (no clickjacking) and `nosniff` are set, and `x-powered-by` is turned off so the server doesn't advertise Express.

**Has anything gone wrong with security?**
Yes. Commit `e87261f` accidentally committed a secret file, and the next commit removed it and added it to `.gitignore`. That taught me to check `git status` before every commit, and that deleting a file doesn't remove it from Git's history.

### Testing and process

**How did you test?**
There are automated unit tests (`npm test`) and browser tests that play the site in Chromium (`npm run test:browser`, 12 checks). I also ran 21 validation tests against the API, a volume test with 30,000 plays, Lighthouse, the W3C validator, an offline test, and keyboard and screen checks. See [Testing](#testing).

**How did you use Git and GitHub?**
Every change is a commit, and the [process diary](#process-diary) follows them. One lesson: my early messages like "." and "fixed bug" weren't useful, and clear messages are part of documentation.

**What was the hardest part?**
_(Your answer. Possibly making the marking feel fair: it went from 2 levels to 5, then got distance in any direction, arrows, and "close enough".)_

**If you had more time?**
Fix the Account layout shift and the video controls. Let Endless work offline. Add a leaderboard (the query is already in the SQL query examples). Run the user testing and act on it.
