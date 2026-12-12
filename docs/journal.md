# Process diary

This diary follows the Git history. Every commit is listed under the day it was made, with what changed. Commits with short messages (like ".", "fixed bug" or "Hotfix") are explained here, from what their diffs actually changed.

Lines starting with **Notes:** are for my own reasons, problems and decisions on that day.

The project was built in an agile way: one small working version first, then a feature at a time, testing as I went and changing direction when something didn't work.

## Sprint 1: getting started (12–15 November)

### Thursday 12 November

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

### Saturday 14 and Sunday 15 November

| Commit | What changed |
|---|---|
| `274bed5` Styling | Cut almost 500 lines from `styles.css` |
| `a6f39b0` Wording | Changed some of the instructions |

**Notes:**

## Sprint 2: marking that feels fair (16–21 November)

### Monday 16 November

| Commit | What changed |
|---|---|
| `c353610` marking has 5 levels now and it counts the pieces of the curve | Marking went from right/wrong to 5 levels (spot on → way off). Curves with asymptotes are split into pieces. |
| `af19320` mark the drawing as soon as u lift the pen… | No more "submit" button. The drawing is marked when the pen lifts. |
| `5cc25c7` line follows the pen properly now… | Fixed the drawn line lagging behind the pen |
| `89f3e72` check how far off the drawing is in any direction | Measured the distance to the nearest point on the curve, not just straight up or down. Before this, steep curves were marked unfairly. |
| `3d02061` count strokes by how far the pen went | A tap no longer counts as a stroke |

**Notes:**

### Wednesday 18 November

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

### Friday 20 and Saturday 21 November

| Commit | What changed |
|---|---|
| `9ad1569` fade your last attempt when the real curve shows up | |
| `386675e` major styling rework | The notebook and graph paper look, about 700 lines of CSS |

**Notes:**

## Sprint 3: hints, scores and accounts (25–30 November)

### Wednesday 25 November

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

### Thursday 26 and Friday 27 November

| Commit | What changed |
|---|---|
| `d04db22` gitignore | |
| `03544e5` rewording | |
| `e87261f` . | **Mistake:** this commit added `data/daily-secret`, a secret value the server used then, to Git, along with some wording changes |
| `268a84a` fixed bug | Removed `data/daily-secret` from the repository and added it to `.gitignore` so it can't happen again. (The current code no longer uses that file.) **Lesson:** check `git status` before committing, and never commit secrets. Anything committed stays in the history even after it's deleted. |
| `206c301` green lines | Graph paper changed from grey to green |

**Notes:**

### Sunday 29 and Monday 30 November

| Commit | What changed |
|---|---|
| `118e7ed` changed some words | |
| `6525a86` Color palatte | Added `Color Palette.png` |
| `d6138cd` fixes for curves and marking | Fixed a stroke being refused as "too short" when the player had simply run out of ink. Added a test for drawing on the wrong side of an asymptote. |

**Notes:**

## Sprint 4: more to play, and the PWA (9–12 December)

### Wednesday 9 December

| Commit | What changed |
|---|---|
| `8e31386` added NEW gamemode | **Endless mode** (`endless.html`, `/api/endless`): random curves that don't count towards stats |
| `4c9dc32` added dark mode and an archive | Dark mode (`theme.js`), the Past days page, and `browser-check.js`, which tests the site in a real browser with Playwright |

**Notes:**

### Thursday 10 and Friday 11 December

| Commit | What changed |
|---|---|
| `ae271f7` new kinds of curves and better marking | Slanted hyperbola, bell curve, S-curve, quartic, inverse square and tangent (14 kinds in total) |
| `d8eaef0` logo and name of website | The project was called "Placeholder" until now. It became **Close Enough**, with a logo and app icons. |

**Notes:**

### Saturday 12 December

| Commit | What changed |
|---|---|
| `6144be6` add a manifest so the site can be installed | `manifest.json` and a `<link rel="manifest">` on every page |
| `63a9aea` add a service worker so the site opens offline | `sw.js` caches every page and file. Network first, falling back to the cache. |
| `ef91491` final commit (added dark mode, how to play) | The how-to-play pop-up with a video (embedded media), Nunito font, dark mode improvements, more tests |
| _documentation commits_ | `database/queries.sql` and everything in `docs/` |

**Notes:**

## Looking back

Things I'd do differently:
- Write clearer commit messages. "." and "fixed bug" don't tell anyone what changed, and this diary had to read the diffs to explain them.
- Commit smaller pieces more often. Some commits (like `ef91491`, 25 files) do several things at once.

**Notes:**
