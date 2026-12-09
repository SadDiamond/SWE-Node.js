# Close Enough

A daily puzzle: find the hidden curve by drawing it.

Each day there are three hidden curves, from easy to hard. Arrows on the edges of the graph show where each curve leaves it. You draw your guess, it gets marked straight away, and you get five attempts to get within 85%. Hints show the type of curve and then spots on it. There's also an Endless mode for practice that works offline, plus Past days, History and Stats.

Close Enough is a progressive web app built with Node.js, Express and SQLite for Year 12 Software Engineering (Programming for the Web).

![Today's curves](docs/storyboard/05-found.png)

## Running the project

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Documentation

| Page | What's in it |
|---|---|
| [Directory structure](docs/structure.md) | Every folder and file, and how the parts fit together |
| [Database map](docs/database.md) | The tables, their fields and types, and how they link |
| [SQL query examples](docs/queries.md) | Real queries with their results: selecting fields, WHERE, joins, GROUP BY, HAVING, and turning rows into JSON |
| [Storyboard](docs/storyboard.md) | Every page and how a player moves between them |
| [Testing](docs/testing.md) | Functional, validation, volume, accessibility and W3C results, and the user testing plan |
| [Process diary](docs/journal.md) | What I worked on each day |

## Checks

`npm test` checks the curve maths, the marking and database upgrades.

`npm run test:browser` plays the game in a real browser, using its own throwaway database. It needs Playwright the first time:

```bash
npm install --save-dev playwright
npx playwright install chromium
```

## Daily curves and offline play

The site can be installed as an app, and Endless works with no connection.
Because the curve maths is sent to the browser for that, the daily curves also depend on a secret only the server knows.
It is made the first time the server starts and kept in `data/daily-secret`, which is not committed.
Keep that file (or set `DAILY_SECRET`) when moving the site to another computer, or future daily curves will change.
