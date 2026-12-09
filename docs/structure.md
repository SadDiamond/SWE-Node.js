# Directory structure

```
SWE-Task1/
├── README.md
├── package.json              npm scripts and the three dependencies (express, sqlite3, katex)
├── package-lock.json
├── data/                     made when the server first runs, not committed
│   ├── app.db                the SQLite database
│   └── daily-secret          random key used to pick each day's curves
├── database/
│   ├── schema.sql            every table, with earlier versions kept as comments
│   └── queries.sql           every query the app runs, commented out in the order they were written
├── design/
│   ├── logo.png              my logo, drawn in Figma
│   └── logo-dark.png         the dark mode version
├── docs/
│   ├── files.txt             core files, read by scripts/create-structure.sh
│   ├── folders.txt           core folders, read by scripts/create-structure.sh
│   ├── structure.md          this page
│   ├── database.md           database map
│   ├── queries.md            SQL examples with their results
│   ├── storyboard.md         every page and how you move between them
│   ├── storyboard/           screenshots for the storyboard
│   ├── testing.md            test results and the user testing plan
│   └── journal.md            process diary
├── public/                   everything the browser loads
│   ├── index.html            Today: the three daily curves
│   ├── past.html             Past days: the last 30 days
│   ├── endless.html          Endless: random curves, works offline
│   ├── history.html          History: finished curves with filters and sorting
│   ├── stats.html            Stats: totals, streaks and averages
│   ├── account.html          Log in, sign up and log out
│   ├── styles.css            all the styling, light and dark mode
│   ├── app.js                page logic: drawing, hints, results, history, stats
│   ├── graph.js              draws the SVG graph, the marked line and the answer
│   ├── curves.js             curve maths and marking, shared by the browser and the server
│   ├── theme.js              light and dark mode switch
│   ├── sw.js                 service worker that caches the site for offline use
│   ├── manifest.json         PWA name, icons and colours
│   ├── icon.svg, icon-dark.svg, icon-192.png, icon-512.png, icon-maskable.png, apple-touch-icon.png
│   ├── fonts/                Patrick Hand and Nunito, with their licences
│   └── media/                the How to play video and its still image
├── scripts/
│   ├── create-structure.sh   BASH script that makes every folder and file in docs/
│   ├── check.js              unit tests for the maths, marking and database upgrades (npm test)
│   ├── browser-check.js      plays the game in a real browser (npm run test:browser)
│   ├── icons.js              builds the icons from the logo (npm run icons)
│   └── fixtures/
│       └── schema-v11.sql    an older schema, used to test database upgrades
└── src/                      the server
    ├── server.js             Express routes, security headers and rate limits
    ├── db.js                 opens SQLite, creates the tables and upgrades older databases
    ├── rules.js              picks and saves each day's curves
    └── auth.js               password hashing and login sessions
```

## How the parts fit together

- The browser loads the pages in `public/`. `app.js` asks the server for data with `fetch` and gets JSON back.
- `src/server.js` answers those requests. It reads and writes the database through `src/db.js`.
- `public/curves.js` is used by both sides. The server uses it to mark attempts and build answers. The browser uses it to play Endless offline.
- `sw.js` keeps a copy of the site's files, so it still opens with no connection.

## Making the structure with BASH

`scripts/create-structure.sh` reads `docs/folders.txt` and `docs/files.txt` and creates anything that is missing. It is safe to run again.

```bash
bash scripts/create-structure.sh
```
