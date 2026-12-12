# Directory structure

```
SWE-Node.js/
├── README.md                  Overview, how to run it, and links to all the documentation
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
├── docs/                      This documentation
│   ├── folders.txt, files.txt Lists read by create-structure.sh
│   ├── storyboard/            Screenshots for the storyboard
│   └── testing/               Screenshots for the testing results
│
└── data/                      Made when the server first starts (not in Git)
    └── app.db                 The SQLite database
```

## How the parts fit together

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

## Making the folders and files

`scripts/create-structure.sh` reads `docs/folders.txt` and `docs/files.txt` and makes anything that's missing:

```bash
bash scripts/create-structure.sh
```

Each line prints `folder` or `file` followed by the path, then `Project structure is ready.` The script can run any number of times. `mkdir -p` and `[ -e "$file" ] || touch "$file"` never overwrite files that already exist.
