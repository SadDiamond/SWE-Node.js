# Viva preparation

These are likely questions, each with a short answer that points at the real code. The answers are starting points. Put them in your own words before the presentation.

## UI and UX

**Who is the app for, and how did that shape the design?**
Students who know some graphs and want a short daily challenge. Three curves a day, easy to hard, take a few minutes. The notebook and graph paper look matches the maths topic and makes it feel less like a test. Feedback appears the moment the pen lifts, so there's never a "submit and wait" step.

**How does a new player learn to play?**
The how-to-play pop-up opens by itself on the first visit only (remembered in `localStorage`). It has a short video and four numbered steps. "Reading the graph" beside the board explains every mark. The easy curve comes first and the harder tabs stay locked, so difficulty ramps up.

**How does the app give feedback?**
Each part of the drawing is coloured from green (spot on) to red (way off). Arrows on the line point towards the curve, and the score appears straight away. The result card breaks the score down (1000, −100 for each extra attempt, −150 for each hint), so the player can see why they got it. See [storyboard 4–6](storyboard.md#4-a-marked-attempt).

**How did you stop the game being too easy or too frustrating?**
Ink is limited, so a player can't scribble over the whole graph. Hints cost points but stop a player being stuck. "Close enough" means the right shape slightly out of place still counts, but only on the last attempt. Marking averages precision (is the ink near the curve?) and coverage (is the curve near ink?), so neither scribbling nor one short perfect line works. See [algorithms.md](algorithms.md#marking-a-drawing).

**How does the layout change on a phone?**
CSS media queries stack the two columns, the menu wraps, and the graph fills the width so it's easy to draw on with a finger. Sizes are in `rem` so text zoom works. See [storyboard 13](storyboard.md#13-on-a-phone).

**What would you change after user testing?**
_(Fill in once the user testing in [testing.md](testing.md#user-testing-plan) is done.)_

## Accessibility and inclusivity

**How can someone who can't use a mouse play a drawing game?**
They tab to the graph, move the pen with the arrow keys, and press Space to put it down and lift it (`app.js`, the `keydown` handler on the graph). The graph's `aria-describedby` points to these instructions. Tested: a keyboard-only line was marked 22%.

**What about colour-blind players?**
The marks never rely on colour alone. The close levels are solid lines that get thinner as they get further off, and the far-off levels are dashed (`stroke-dasharray` in `styles.css`). The arrows show which way to move.

**How do screen reader users know what happened?**
Results and errors go into a `role="status" aria-live="polite"` element, which is read out. At the end of the day, focus moves to the "Today's result" heading. Formulas are MathML, not pictures, so they can be read out.

**How did you test accessibility?**
Lighthouse scored 100 for accessibility on all six pages, and the W3C validator found 0 HTML errors. By hand, I tabbed through every page, drew with only the keyboard, and tried reduced motion, dark mode and phone size. See [testing.md](testing.md#accessibility).

**Did testing find any problems?**
Yes. With reduced motion on, the video never plays and has no controls, so those players can't choose to watch it. The fix is to add the `controls` attribute. Also, the Account page jumps when it loads (layout shift 0.876), because the forms are hidden until the server says whether you're logged in.

**What else is inclusive about it?**
Dark mode follows the device setting. Animations and the video stop with `prefers-reduced-motion`. Fonts are served from the site itself, so no visitor data goes to a font company and they work offline. Playing never needs an account.

## Progressive web app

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

## Front end and back end

**What runs in the browser, and what runs on the server?**
Browser: drawing, showing marks, tabs, dark mode, and turning JSON into the page (`app.js`, `graph.js`). Server: making curves, marking, scoring, accounts, and every database query (`server.js`, `rules.js`, `auth.js`).

**Why is the marking done on the server?**
Anything in the browser can be read or changed by the player. If the curve's formula were sent to the browser, the answer could be found in DevTools, and a player could also fake their score. The server only sends the curve's shape hints (edge arrows, ink allowed), never the formula, until the curve is finished.

**How does data get from the database to the page?**
`db.js` wraps SQLite's callback in a Promise. The rows come back as JavaScript objects, and Express's `response.json()` turns them into JSON. `app.js` calls `fetch`, then `.json()`, then puts the values into the page with `textContent`. See [queries.md](queries.md#from-sql-to-json-for-the-front-end).

**Why Node.js, Express and SQLite?**
Node.js and SQLite were required. Express is the most common Node web framework: routing, JSON parsing and static files take a few lines. SQLite is one file with no separate server, so it's easy to set up and back up, and it's plenty fast for this (see the volume test). There are only three dependencies: `express`, `sqlite3` and `katex`.

## Database

**Explain your tables and how they link.**
`users` 1→many `plays`. `machines` (one hidden curve) 1→many `plays`. `plays` 1→many `goes` (attempts). `families` (kind of curve) 1→many `machines`. `users` 1→many `sessions`. See the [diagram](database.md).

**Why did you choose those data types and lengths?**
SQLite has `INTEGER`, `REAL`, `TEXT` and `BLOB`. Lengths and ranges are set with `CHECK`: usernames 3–20 characters, `goes` 0–5, the hash exactly 128 hex characters. Dates are `TEXT` in `YYYY-MM-DD` because that sorts correctly and works with `date()`. Status is `TEXT` with `CHECK (status IN (...))` because SQLite has no ENUM.

**Why put constraints in the database if the server already checks?**
Defence in depth. If the server has a bug, the database still refuses bad data. [queries.md](queries.md#the-constraints-stopping-bad-data) shows each one working.

**What's the difference between WHERE and HAVING?**
`WHERE` filters rows before grouping. `HAVING` filters groups after `GROUP BY`. The Stats page uses `HAVING COUNT(plays.id) > 0` to only show kinds of curve that have been played.

**When did you use a LEFT JOIN and why?**
For the extra part of a curve (most curves have none), and to find curves a player hasn't played. An `INNER JOIN` would drop the rows with no match.

**Did your indexes help?**
The volume test showed two of them didn't. `UNIQUE (user_id, machine_id)` already makes an index starting with `user_id`, so SQLite used that one either way. It's a good example of measuring before optimising. See [testing.md](testing.md#do-the-indexes-help).

## Security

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

## Testing and process

**How did you test?**
There are automated unit tests (`npm test`) and browser tests that play the site in Chromium (`npm run test:browser`, 12 checks). I also ran 21 validation tests against the API, a volume test with 30,000 plays, Lighthouse, the W3C validator, an offline test, and keyboard and screen checks. See [testing.md](testing.md).

**How did you use Git and GitHub?**
Every change is a commit, and the [process diary](journal.md) follows them. One lesson: my early messages like "." and "fixed bug" weren't useful, and clear messages are part of documentation.

**What was the hardest part?**
_(Your answer. Possibly making the marking feel fair: it went from 2 levels to 5, then got distance in any direction, arrows, and "close enough".)_

**If you had more time?**
Fix the Account layout shift and the video controls. Let Endless work offline. Add a leaderboard (the query is already in queries.md). Run the user testing and act on it.
