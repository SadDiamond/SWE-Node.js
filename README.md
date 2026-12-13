# Close Enough

A daily puzzle: find the hidden curve by drawing it.

Each day there are three hidden curves, from easy to hard. Arrows on the edges of the graph show where each curve leaves it. You draw your guess, it gets marked straight away, and you get five attempts to get within 85%. Hints show the type of curve and then spots on it. There's also an Endless mode for practice, plus Past days, History and Stats.

## Running the project

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:6767.

## Checks

`npm test` checks the curve maths and marking.

`npm run test:browser` plays the game in a real browser, using its own throwaway database. It needs Playwright the first time:

```bash
npm install --save-dev playwright
npx playwright install chromium
```
