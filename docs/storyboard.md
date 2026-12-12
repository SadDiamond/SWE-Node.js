# Storyboard

The screenshots are of the finished site. They were taken on 12 December 2026 with the [sample data](queries.md) loaded. A new player called Demo plays today's first curve, and Sam is a player who has used the site every day for a month.

## How the pages connect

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

## 1. How to play

![How to play pop-up](storyboard/01-how-to-play.png)

On the first visit a `<dialog>` explains the game, with a short looping video of someone playing. The video is muted, has a poster image, and has a caption that describes what happens in it, so a player who can't see it still gets the information. The "How to play" button opens it again at any time. The visit is remembered in `localStorage`, so it only opens by itself once.

## 2. Account

![Account page](storyboard/02-account.png)

Log in and sign up are two separate forms, one above the other. Each field has a visible `<label>`, and the username rule is written under the box before anyone gets it wrong. Errors appear in a status line that screen readers announce. Playing doesn't need an account.

## 3. Today's curves

![Today, before drawing](storyboard/03-today.png)

There are three tabs, Easy, Medium and Hard, and later ones stay locked until the earlier one is finished. The arrows on the bottom edge show where the hidden curve leaves the graph, which gives the player somewhere to start. The ink bar below the graph shows how much line they can draw.

## 4. A marked attempt

![First attempt, marked](storyboard/04-first-attempt.png)

The drawing is marked as soon as the pen lifts. This guess was a sloping line, but the real curve is a V pointing down, so the whole line is red and dashed (way off). The arrows show which way to move. The line uses both colour and dash style, so a colour-blind player can still read it. "Reading the graph" explains every mark. One of the five circles is filled in to show an attempt used.

## 5. Using a hint

![Hint showing the kind of curve](storyboard/05-hint.png)

The first hint names the kind of curve and describes it in words. The next two put a dot on the curve. Each hint costs 150 points, and the button text says so before it's pressed.

## 6. Finding the curve

![Curve found](storyboard/06-found.png)

The second attempt traced the V and scored 100% accuracy. The result card shows how the score was worked out: 1000, minus 100 for the extra attempt, minus 150 for the hint, giving 750. It also shows the kind of curve and the formula, `y = −2|x + 2|`. The real curve is drawn over the faded attempt. "Next curve" unlocks Medium.

## 7. Today's result

![End of day summary](storyboard/07-end-of-day.png)

After all three curves, Sam sees the day's total and a line for each curve. Keyboard focus moves to the "Today's result" heading (the blue outline), so screen reader users hear that the day is finished. "Copy result" copies a text summary to share.

## 8. Past days

![Past days](storyboard/08-past-days.png)

The last 30 days, each showing the points scored. Any day can be opened and played.

## 9. Endless

![Endless](storyboard/09-endless.png)

Random curves, one after another, at any difficulty. They don't count towards points or stats, so this is for practice.

## 10. History, filtered and sorted

![History filtered to hard curves, best first](storyboard/10-history.png)

Every finished curve, with four drop-downs: difficulty, type of curve, result and order. Here it's showing Sam's hard curves, highest score first. Each change sends a new request to `/api/history`, which builds the `WHERE` and `ORDER BY` (see [algorithms.md](algorithms.md#query-options-on-the-history-page)). Formulas are proper maths (MathML), which screen readers can read out.

## 11. Stats

![Stats](storyboard/11-stats.png)

Totals, streaks, best day, then a table for each difficulty and each kind of curve. Every number comes from a `GROUP BY` query in [queries.md](queries.md#group-by).

## 12. Dark mode

![Dark mode](storyboard/12-dark-mode.png)

Dark mode follows the device setting (`prefers-color-scheme`) until the player presses the button, and their choice is then remembered on every page. `theme.js` runs in the `<head>`, so the page never flashes white before turning dark.

## 13. On a phone

![Endless on an iPhone 13](storyboard/13-phone.png)

On a narrow screen the menu wraps, the two columns stack, and the graph fills the width so it's easy to draw on with a finger. Everything is sized in `rem` and percentages, so it also works when the text size is turned up.
