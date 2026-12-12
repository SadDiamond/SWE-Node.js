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

## Documentation

| Document | What's in it |
|---|---|
| [Process diary](docs/journal.md) | Every commit by day: what changed and why |
| [Storyboard](docs/storyboard.md) | Every page, how they connect, with screenshots |
| [Directory structure](docs/structure.md) | Every folder and file, and how the parts fit together |
| [Database map](docs/database.md) | Entity relationship diagram, every table and field, and the design choices |
| [SQL query examples](docs/queries.md) | Real queries with real results: selecting fields, WHERE, joins, GROUP BY, HAVING, constraints, and SQL to JSON |
| [All queries](database/queries.sql) | Every query the app runs and every earlier version of the tables, commented out as a record |
| [Algorithms and IPO tables](docs/algorithms.md) | Input, process and output for every route, and pseudocode for marking, scoring and filtering |
| [Testing](docs/testing.md) | Functional, validation, volume, accessibility, W3C, offline and user testing |
| [Viva preparation](docs/viva.md) | Likely questions about UI, UX, accessibility, PWAs, the database and security |

## Requirements checklist

| Requirement | Where |
|---|---|
| A working menu with multiple pages | Six pages: Today, Past days, Endless, History, Stats, Account ([storyboard](docs/storyboard.md#how-the-pages-connect)) |
| Embedded media | How-to-play video, WebM and MP4 with a poster and caption (`public/media/`, [storyboard 1](docs/storyboard.md#1-how-to-play)) |
| Pages displaying data from the database | Today, Past days, History and Stats all come from SQL ([queries.md](docs/queries.md)) |
| Filter or sort | History: filter by difficulty, type of curve and result, sort five ways ([storyboard 10](docs/storyboard.md#10-history-filtered-and-sorted)) |
| Offline functionality | `public/sw.js` caches every page and file ([testing](docs/testing.md#offline-and-installing-pwa)) |
| `manifest.json` for installing | `public/manifest.json`, with 192 px, 512 px, maskable and SVG icons |
| Front end processing | Drawing, marks, tabs and dark mode in `public/app.js` and `public/graph.js` |
| Back end processing | Marking, scoring and accounts in `src/` |
| SQL database | SQLite, 6 tables ([database map](docs/database.md)) |
| Bash script to make folders and files | `scripts/create-structure.sh`, reading `docs/folders.txt` and `docs/files.txt` |
| JavaScript that turns SQL into JSON | `src/db.js` and `src/server.js` ([explained here](docs/queries.md#from-sql-to-json-for-the-front-end)) |
| W3C and Lighthouse testing | [testing.md](docs/testing.md#w3c-validation) |
