# Testing

Unless a section says otherwise, everything here was run on 12 December 2026 against the code in this repository. Results are copied exactly, including the things that failed or need work.

## Summary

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

## Functional tests

### Maths and marking (`npm test`)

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

### Playing in a real browser (`npm run test:browser`)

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

### Test cases by hand

| # | Test | Steps | Expected | Actual | Pass |
|---|---|---|---|---|---|
| F1 | Draw the right curve | Trace the curve on Easy | "Spot on", score shown, Medium unlocks | As expected ([screenshot](storyboard/06-found.png)) | ✅ |
| F2 | Draw the wrong curve | Draw a sloping line when the curve is a V | Red dashed line, arrows towards the curve, 1 attempt used | As expected ([screenshot](storyboard/04-first-attempt.png)) | ✅ |
| F3 | Hints | Press Hint three times | Kind of curve, then 2 dots, −150 each, button disabled after 3 | Kind of curve shown, 2 dots, "You've used all your hints for this curve.", button disabled | ✅ |
| F4 | Out of attempts | 5 flat lines along the top of the graph | "Out of attempts", answer shown | "Out of attempts", score 0, formula shown | ✅ |
| F5 | Locked curves | Open Hard before Easy is done, as a logged-in player | Refused | `409 "Finish the earlier curves first."` | ✅ |
| F6 | Saved progress | Log in, use 1 attempt, reload | Attempt and drawing come back | As expected | ✅ |
| F7 | History filters | Difficulty = Hard, Order = Highest score | Only hard curves, best first | 31 curves, 1000 at the top ([screenshot](storyboard/10-history.png)) | ✅ |
| F8 | Stats match the data | Compare the Stats page with the SQL in queries.md | Same numbers | 77220 points, 76 of 93 found, by difficulty 966 / 925 / 600 ([screenshot](storyboard/11-stats.png)) | ✅ |
| F9 | Log out | Press Log out | Name in menu goes back to "Log in", History needs logging in | Menu says "Log in", `/api/history` gives 401 | ✅ |

## Validation tests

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

The database refuses bad data too, even if the server let it through. See [queries.md](queries.md#the-constraints-stopping-bad-data).

### Security headers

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

## Volume test

A copy of the sample database was filled with 1,000 extra players, each with 30 finished curves and 1 to 5 attempts. That came to 1,005 users, 30,261 plays and 90,612 attempts, an 11 MB database. Each request was then timed 20 times as Sam, the player with the most results.

| Request | Median | Slowest |
|---|---|---|
| `GET /api/today` | 13.1 ms | 31.9 ms |
| `GET /api/days` | 1.0 ms | 1.9 ms |
| `GET /api/history` | 4.2 ms | 7.9 ms |
| `GET /api/history?slot=3&sort=best` | 2.0 ms | 2.7 ms |
| `GET /api/stats` (5 queries) | 1.7 ms | 2.0 ms |

`/api/today` is the slowest because it works out each curve's shape across the graph (pieces, ink and edge arrows), not because of the database.

### Do the indexes help?

The totals query from the stats page was timed 200 times with and without `idx_plays_user` and `idx_goes_play`:

| | With the indexes | Without |
|---|---|---|
| Stats totals query | 0.087 ms | 0.090 ms |
| Latest drawing for a play | 0.077 ms | 0.071 ms |
| `EXPLAIN QUERY PLAN` | `SEARCH plays USING INDEX idx_plays_user (user_id=?)` | `SEARCH plays USING INDEX sqlite_autoindex_plays_1 (user_id=?)` |

There was no difference. Without its own index, SQLite used `sqlite_autoindex_plays_1`, the index it makes automatically for `UNIQUE (user_id, machine_id)`. Because that index starts with `user_id`, it already makes finding one player's plays fast. Either way it's a `SEARCH` through an index, not a `SCAN` of all 30,261 rows. `UNIQUE (play_id, number)` covers `goes` in the same way. The two indexes could be removed without slowing anything down.

## Accessibility

### Lighthouse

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

### What's built in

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

### Checked by hand

| Test | Result |
|---|---|
| Tab through Endless from the top | Skip link → logo → Today → Past days → Endless → History → Stats → Log in → Dark mode → How to play → Any → Easy → Medium… A logical order, and the focus outline is visible each time. |
| Draw with only the keyboard | Focus the graph, Space, Right arrow ×30, Space. The line was marked: "22% Trace over the green bits and fix the rest." |
| Turn on reduced motion | The how-to-play video stays paused on its poster image |
| Dark mode on every page | Works. The browser test checks every page's background really changes. |
| iPhone 13 size | Menu wraps, columns stack, graph fills the width ([screenshot](storyboard/13-phone.png)) |

**Small issue found:** with reduced motion turned on, the video never plays and there are no controls to start it. Adding the `controls` attribute to the `<video>` would let those players choose to watch it.

## W3C validation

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

## Offline and installing (PWA)

The manifest gives the name, colours, `"display": "standalone"` and four icons (192 px, 512 px, a maskable icon for Android, and an SVG). On the first visit, `sw.js` caches 24 files: every page, the CSS, the JavaScript, the fonts, the icons, the manifest and the video.

The test loaded the site, waited for the service worker, then turned the network off, the same as ticking "Offline" in DevTools → Network.

| Page | Loads offline? | What it shows |
|---|---|---|
| Today | ✅ 200 | The menu and "You're offline, and this needs a connection to the server." ([screenshot](testing/offline-today.png)) |
| Endless | ✅ 200 | The same message ([screenshot](testing/offline-endless.png)) |
| Past days, History, Stats, Account | ✅ 200 | Page and menu, with the offline message |
| `how-to-play.mp4` | ✅ 200 | The video plays from the cache |

`sw.js` tries the network first and saves a fresh copy of every file it gets, falling back to the cache when there's no connection. This means a player always gets the newest version when they're online. Requests to `/api/` are never cached, so scores and history are never out of date.

**Limitation:** offline, the site opens and explains why it can't continue, but a curve can't be played. The hidden curve and the marking stay on the server on purpose, so the answer can't be read from the browser. A future version could let Endless work offline, because Endless curves don't count towards anything and so don't need to be kept secret.

## User testing (plan)

This needs real people and hasn't been done yet. Fill in the tables after each session.

### How to run a session
1. Use a phone and a laptop. Clear the site's data first so the how-to-play pop-up appears.
2. Give each tester the tasks one at a time. Don't help unless they're stuck for over a minute.
3. Write down what they do and say, and time each task.
4. Ask the questions afterwards.

Try to include at least one person who uses a screen reader or the keyboard only, and one who doesn't usually play games.

### Tasks
1. Work out what the game wants you to do.
2. Find today's easy curve.
3. Use a hint.
4. Make an account and log in.
5. Find your worst score on the History page.
6. Turn on dark mode.
7. Play a curve from last week.

### Results

| Tester | Device | Task | Done? | Time | What happened / what they said |
|---|---|---|---|---|---|
| | | | | | |
| | | | | | |
| | | | | | |

### Questions to ask afterwards
- What was confusing?
- Did the colours and arrows make sense?
- Was there anything you expected to be able to do but couldn't?
- How hard did the hard curve feel?
- Would you come back tomorrow? Why or why not?

### What I changed after user testing

| Feedback | Change | Commit |
|---|---|---|
| | | |
