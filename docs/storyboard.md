# Storyboard

How a player moves through the site, with a screenshot of each step. The screenshots are from the finished site at 1280 × 800.

## How the pages connect

```mermaid
flowchart LR
    Account[Account<br>log in / sign up] --> Today
    Today[Today<br>3 curves] -->|How to play| HowTo[How to play popup]
    HowTo --> Today
    Today -->|draw| Marked[Attempt marked]
    Marked -->|try again| Today
    Marked -->|85% or more, or 5 attempts| Result[Result card]
    Result -->|Next curve| Today
    Result -->|after the hard curve| Summary[Today's result]
    Summary -->|Past days| Past[Past days]
    Past -->|Play| Today
    Today --- Endless[Endless]
    Today --- History[History]
    Today --- Stats[Stats]
```

Every page has the same menu at the top: Today, Past days, Endless, History, Stats, Log in (or your username) and the Dark mode button.

## 1. Making an account

![Account page](storyboard/01-account.png)

Log in on the left or sign up on the right. You can play without an account, but your scores are only saved if you have one. After signing up you go straight to Today.

## 2. How to play

![How to play popup](storyboard/02-how-to-play.png)

Opens by itself the first time. The video shows a real game: a rough first attempt, then one that finds the curve. The steps scroll underneath while "Got it" stays at the bottom. You can open it again any time with the How to play button.

## 3. Today's curves

![Today before drawing](storyboard/03-today.png)

Three hidden curves, easy to hard. The arrows on the edges show where today's curve leaves the graph. The tabs show which curve you're on and lock the next ones until you finish.

## 4. A marked attempt

![After the first attempt](storyboard/04-first-attempt.png)

Lift the pen and the attempt is marked straight away. The line turns green where it's close and dashed red where it's off, and arrows point towards the real curve. The score and advice appear under the attempt dots. Here the shape is right but too high.

## 5. Finding the curve

![Result card](storyboard/05-found.png)

At 85% or more the curve is found. The real curve is drawn over your faded attempt, and the result card shows the score, how it was worked out, the type of curve and its formula. The heading depends on how close you got: "Spot on", "Nailed it" or "Found it".

## 6. Hints

![Hints on the medium curve](storyboard/06-hints.png)

The first hint names the type of curve and describes its shape. The next two put dots on the curve. Each hint costs 150 points.

## 7. Today's result

![End of the day](storyboard/07-end-of-day.png)

After the third curve you get the day's total on a notebook page, with each curve's points. "Copy result" copies a short summary to share.

## 8. Past days

![Past days](storyboard/08-past-days.png)

The last 30 days. Days you haven't finished have a Play button, and finished days show their points. They count towards your points and history, but not your streak.

## 9. Endless

![Endless, Loops and turns](storyboard/09-endless.png)

Random curves for practice, at any difficulty or "Loops and turns". This loop doesn't reach the edges, so it starts with a free dot. Endless works with no connection.

## 10. History

![History](storyboard/10-history.png)

Every curve you've finished, with its formula. Filter by difficulty, type of curve and result, and sort by date, score or attempts.

## 11. Stats

![Stats](storyboard/11-stats.png)

Points and day streak at the top, then the other totals, then tables for each difficulty and each type of curve.

## 12. Dark mode

![Dark mode](storyboard/12-dark-mode.png)

The dark mode looks like a blackboard. The button in the menu switches modes and remembers your choice, and the change spreads out from the button like ink.

## 13. On a phone

<img src="storyboard/13-phone.png" alt="Endless on a phone" width="300">

Everything stacks into one column on a phone, and the graph can be drawn with a finger.
