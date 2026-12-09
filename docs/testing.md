# Testing

All the results below were recorded on 9 December 2026. The user testing section at the end is a plan for testing with real people, with tables to fill in.

## Summary

| Kind of test | How | Result |
|---|---|---|
| Functional (maths and marking) | `npm test`, 172 checks | All pass |
| Functional (playing in a browser) | `npm run test:browser`, 16 scenarios | All pass |
| Validation | 16 bad requests sent straight to the server | All refused with a clear message. 1 message fixed (see below) |
| Volume | 1,001 players, 30,093 plays, 90,279 attempts | Every page's data loads in 14 ms or less on average |
| Accessibility | axe-core on every page, light and dark mode | 0 violations |
| HTML | W3C Nu HTML Checker on every page | 0 errors |
| CSS | W3C CSS checker | Only flags newer CSS it doesn't recognise (see below) |
| User testing | Real people playing | Plan below, to be done |

## Functional tests

### Maths and marking (`npm test`)

`scripts/check.js` runs 172 checks. They cover:

- every type of curve giving the right value at known points, and its formula being written correctly;
- where curves leave the graph, their asymptotes, and how many pieces they come in;
- marking: a perfect tracing scores 100%, a flat line or a scribble scores low, a drawing on the wrong side of an asymptote is "way off", and a loop drawn as a loop is matched part by part;
- "close enough": the right shape slightly out of place counts, but a smooth arch drawn on a sharp V does not;
- drawings being checked (too many strokes, points off the graph, values that aren't numbers);
- the ink limit, hints, scores never going below 0, and the free starting dot for loops;
- every type of curve turning up over a year of daily curves, with no daily curve ever ending in mid-air;
- the list of curve types in the browser code matching the database;
- an old database being upgraded without losing a player's score or drawings.

### Playing in a real browser (`npm run test:browser`)

`scripts/browser-check.js` starts its own server with a throwaway database and plays the site in Chromium.

| # | Scenario | Result |
|---|---|---|
| 1 | The How to play popup opens on the first visit only | Pass |
| 2 | An attempt is marked, and after the last one the answer is shown (or kept back for guests until tomorrow) | Pass |
| 3 | Running out of ink on a curve in pieces still gets the attempt marked | Pass |
| 4 | A past day can be opened and played, and guests see its answer | Pass |
| 5 | A logged-in player keeps their attempts after reloading | Pass |
| 6 | Every page loads in dark mode with no errors | Pass |
| 7 | The first hint says what type of curve it is, and double-clicking only uses one hint | Pass |
| 8 | A guest keeps their attempts and hints after reloading | Pass |
| 9 | A second tab catches up instead of getting stuck | Pass |
| 10 | A loop can be played in Endless and is shown in full at the end | Pass |
| 11 | The right shape in the wrong place only counts on the last attempt | Pass |
| 12 | Too many wrong passwords, or too many requests, are refused for a while | Pass |
| 13 | Odd or doubled requests get a clear answer, and guests can't skip to the answer | Pass |
| 14 | With no connection the site still opens and Endless can be played | Pass |
| 15 | Switching theme back and forth leaves no animations behind | Pass |
| 16 | The theme button switches modes and remembers the choice | Pass |

## Validation tests

Bad input sent straight to the server, skipping the page's own checks. Every one is refused with a status code and a message the page can show.

| Test | Status | Message |
|---|---|---|
| Username too short (`ab`) | 400 | Usernames need 3 to 20 letters, numbers or underscores. |
| Username with a space | 400 | Usernames need 3 to 20 letters, numbers or underscores. |
| Password too short | 400 | Passwords need at least 8 characters. |
| Password over 100 characters | 400 | Passwords can be up to 100 characters long. |
| Username already taken | 409 | That username is taken. |
| Wrong password | 401 | Wrong username or password. |
| Request with no body | 400 | That hint didn't work. Try reloading the page. |
| Broken JSON | 400 | Something went wrong sending that. Try again. |
| Drawing that isn't a list | 400 | That drawing didn't come through properly. Try again. |
| A point off the graph | 400 | That drawing didn't come through properly. Try again. |
| More ink than allowed | 400 | That drawing used more ink than you have. |
| Attempt number 9 | 400 | That attempt didn't work. Try reloading the page. |
| A curve that doesn't exist | 404 | We couldn't find that curve. |
| History without logging in | 401 | Log in to do that. |
| A day older than 30 days | 404 | That day is not available. |
| An address that doesn't exist | 404 | We couldn't find that page. |

The database also refuses bad values on its own, even if the code had a bug. For example, a score of 5000 is refused by `CHECK (score BETWEEN 0 AND 1000)` (see [queries.md](queries.md)).

**Found and fixed during testing:** a hint request with no body used to say "You've used all your hints for this curve.", which wasn't true. It now says "That hint didn't work. Try reloading the page.", and the "used all your hints" message only shows when you really have used all three.

## Volume test

A database was filled with 1,000 extra players, each with 30 finished curves and 1 to 5 attempts each. One player had played all 93 curves. Each request was then timed 20 times as that player.

| Data | Amount |
|---|---|
| Players | 1,001 |
| Curves | 93 |
| Plays | 30,093 |
| Attempts | 90,279 |
| Database size | 11.4 MB |

| Request | Average | Slowest |
|---|---|---|
| Today's curves (`/api/today`) | 14 ms | 38 ms |
| Past days (`/api/days`) | 2 ms | 3 ms |
| History, newest first | 6 ms | 11 ms |
| History, hard curves found, best first | 3 ms | 3 ms |
| Stats | 3 ms | 4 ms |

20 attempts marked at the same moment all succeeded (status 200) and finished in 60 ms together. The indexes on `plays(user_id)`, `attempts(play_id)` and `curves(type_id)` keep History and Stats fast even with tens of thousands of rows.

The rate limits held as well. While filling the sample database for [queries.md](queries.md), one player sending attempts very quickly was told "You're going really fast. Wait a moment and try again." after 60 in a minute.

## Accessibility

### Automated check

[axe-core](https://github.com/dequelabs/axe-core) checked every page against WCAG 2.1 A and AA plus best-practice rules, logged in, in light and dark mode. The How to play popup was checked on its own as well.

| Page | Rules passed (light / dark) | Violations |
|---|---|---|
| Today | 45 / 45 | 0 |
| Past days | 38 / 38 | 0 |
| Endless | 45 / 45 | 0 |
| History | 48 / 48 | 0 |
| Stats | 46 / 46 | 0 |
| Account | 39 / 39 | 0 |
| How to play popup | 12 | 0 |

### What's built in

- **Keyboard:** everything can be reached with Tab, and the graph can be drawn with the arrow keys and Space. A "Skip to content" link comes first, and focus goes back to the graph after "Next curve".
- **Colour:** text contrast is at least 4.5:1 in both modes. The marking doesn't rely on colour alone, because "well off" and "way off" are dashed and crossing an asymptote is dotted.
- **Screen readers:** the graph has a text description (where the curve leaves the edges, any dots, your last score and the grey bars). Messages are read out as they appear, and the ink bar is a labelled progress bar.
- **Motion:** with "reduce motion" turned on, the How to play video doesn't play by itself and the score and theme animations are switched off.
- **Phones and zoom:** no sideways scrolling at phone width or at 200% zoom, and wide tables scroll inside their own box.

## W3C validation

**HTML:** the [Nu HTML Checker](https://validator.github.io/validator/) (the W3C validator) found **0 errors** in all six pages. It gave three notes about empty headings. These are the result card headings, which `app.js` fills in when a curve is finished.

**CSS:** the W3C CSS checker reported 5 errors, all for newer CSS it doesn't know yet:

- `vector-effect: non-scaling-stroke`, an SVG property that keeps the crayon circle's line the same width;
- `@supports not selector(::-webkit-scrollbar)`, which checks whether the browser can style scrollbars;
- `::view-transition-old(root)` and `::view-transition-new(root)`, which make the ink-spreading theme switch.

All of these work in current Chrome, Edge, Safari and Firefox, and browsers that don't know them just skip them.

## User testing (plan)

To be done with real people. Ideally get 3 to 5 testers who have never seen the game, including at least one who doesn't like maths and one who uses a phone.

### How to run a session

1. Give them the site without explaining anything. Watch, and don't help unless they're completely stuck.
2. Ask them to think out loud.
3. Give them the tasks below one at a time and note what happens.
4. Ask the questions at the end.

### Tasks

| # | Task | What to watch for |
|---|---|---|
| 1 | Work out what the game is and how to play | Do they read How to play? How long until they start drawing? |
| 2 | Find today's easy curve | How many attempts? Do they use the arrows on the edges? |
| 3 | Use a hint on the medium curve | Do they find the Hint button? Is the shape hint useful? |
| 4 | Make an account | Any confusion with the form or messages? |
| 5 | Find a curve you got wrong in History | Do they use the filters? |
| 6 | Switch to dark mode and back | Do they find the button? |
| 7 | Play one Endless curve on a phone | Does drawing with a finger work? Any scrolling problems? |
| 8 | (Keyboard only) Draw on the graph without a mouse | Can they find the keyboard instructions? |

### Results

| Tester | Device | Task | Completed? | Time | What happened / what they said |
|---|---|---|---|---|---|
| | | | | | |
| | | | | | |
| | | | | | |

### Questions to ask afterwards

1. How would you describe the game to a friend?
2. Was anything confusing? What?
3. Did the marking feel fair?
4. Was anything hard to see or read?
5. Would you play again tomorrow? Why or why not?

| Tester | Answers |
|---|---|
| | |
| | |
| | |

### What I changed after user testing

| Problem found | Change made |
|---|---|
| | |
