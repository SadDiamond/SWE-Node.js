const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const katex = require('katex');
const { all, initialiseDatabase, run } = require('./db');
const auth = require('./auth');
const rules = require('./rules');

const app = express();
const port = Number(process.env.PORT) || 6767;
const publicDirectory = path.join(__dirname, '..', 'public');

app.disable('x-powered-by');
// How many proxies sit in front of the server. Without it everyone behind one looks like the same address.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);
app.use(express.json({ limit: '100kb' }));
app.use((request, _response, next) => {
  if (!request.body || typeof request.body !== 'object') request.body = {};
  next();
});

app.use((_request, response, next) => {
  response.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY'
  });
  next();
});
app.use(express.static(publicDirectory, { extensions: ['html'] }));
app.use('/katex', express.static(path.join(path.dirname(require.resolve('katex/package.json')), 'dist')));
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});
app.use(auth.loadUser);

function formulaMath(curve, large) {
  return katex.renderToString(rules.describe(curve), {
    output: 'mathml', displayMode: large, throwOnError: false
  });
}

function route(handler) {
  return (request, response, next) => handler(request, response).catch(next);
}

function cleanText(value, longest) {
  return typeof value === 'string' ? value.trim().slice(0, longest) : '';
}

app.get('/api/me', (request, response) => {
  response.json({ user: request.user || null });
});

app.post('/api/signup', route(async (request, response) => {
  const username = cleanText(request.body.username, 20).toLowerCase();
  const displayName = cleanText(request.body.displayName, 30) || username;
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return response.status(400).json({ error: 'Usernames need 3 to 20 letters, numbers or underscores.' });
  }
  if (password.length < 8) {
    return response.status(400).json({ error: 'Passwords need at least 8 characters.' });
  }
  if (password.length > 100) {
    return response.status(400).json({ error: 'Passwords can be up to 100 characters long.' });
  }
  const taken = await all('SELECT id FROM users WHERE username = ?', [username]);
  if (taken.length > 0) {
    return response.status(409).json({ error: 'That username is taken.' });
  }

  const salt = auth.newSalt();
  const hash = await auth.hashPassword(password, salt);
  let result;
  try {
    if (request.player?.isGuest) {
      await run(
        `UPDATE users
         SET username = ?, display_name = ?, password_hash = ?, password_salt = ?, is_guest = 0, created_at = CURRENT_TIMESTAMP
         WHERE id = ? AND is_guest = 1`,
        [username, displayName, hash, salt, request.player.id]
      );
      result = request.player;
    } else {
      result = await run(
        'INSERT INTO users (username, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?)',
        [username, displayName, hash, salt]
      );
    }
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') return response.status(409).json({ error: 'That username is taken.' });
    throw error;
  }
  if (request.player?.isGuest) await run('DELETE FROM sessions WHERE user_id = ?', [result.id]);
  await auth.startSession(response, result.id);
  response.status(201).json({ id: result.id });
}));

// Nothing is deleted from the guest until their plays have moved, so a failure partway can be tried again.
async function moveGuestPlays(guestId, userId) {
  const played = (id) => all('SELECT * FROM plays WHERE user_id = ? ORDER BY curve_id', [id]);
  const kept = new Map((await played(userId)).map((play) => [play.curve_id, play]));

  for (const play of await played(guestId)) {
    const own = kept.get(play.curve_id);
    if (own) {
      const guestIsAhead = own.status === 'playing' && (play.status !== 'playing' || play.attempts >= own.attempts);
      if (!guestIsAhead) continue;

      // Both sets of attempts and the most hints count, so starting again as a guest never pays off.
      const most = play.status === 'playing' ? rules.MAX_ATTEMPTS - 1 : rules.MAX_ATTEMPTS;
      const attempts = Math.min(most, play.attempts + own.attempts);
      const hints = Math.max(play.hints, own.hints);
      const score = play.status === 'playing' ? null : rules.scoreFor(play.accuracy, attempts, hints);
      await run('DELETE FROM plays WHERE id = ?', [own.id]);
      await run('UPDATE plays SET user_id = ?, attempts = ?, hints = ?, score = ? WHERE id = ?',
        [userId, attempts, hints, score, play.id]);
    } else {
      await run('UPDATE plays SET user_id = ? WHERE id = ?', [userId, play.id]);
    }
  }
  await run('DELETE FROM users WHERE id = ? AND is_guest = 1', [guestId]);
}

app.post('/api/login', route(async (request, response) => {
  const username = cleanText(request.body.username, 20).toLowerCase();
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  if (!auth.mayTryLogin(request.ip, username)) {
    return response.status(429).json({ error: 'Too many tries. Wait 15 minutes and try again.' });
  }
  const users = await all('SELECT * FROM users WHERE username = ?', [username]);
  if (!(await auth.passwordMatches(password, users[0]))) {
    return response.status(401).json({ error: 'Wrong username or password.' });
  }
  auth.loginWorked(request.ip, username);
  if (request.player?.isGuest) await moveGuestPlays(request.player.id, users[0].id);
  await auth.clearExpired();
  await auth.startSession(response, users[0].id);
  response.json({ id: users[0].id });
}));

app.post('/api/logout', route(async (request, response) => {
  await auth.endSession(request, response);
  response.status(204).end();
}));

async function findCurve(id) {
  const endless = /^r(\d{1,10})s([123])$/.exec(id);
  if (endless) {
    const slot = Number(endless[2]);
    const curve = rules.curveFromSeed(Number(endless[1]), slot);
    return {
      ...curve,
      id,
      slot,
      endless: true,
      type_name: rules.TYPES[curve.type_id].name,
      type_description: rules.TYPES[curve.type_id].description,
      extra_name: curve.extra_type_id ? rules.TYPES[curve.extra_type_id].name : null
    };
  }

  const curves = await all(
    `${rules.CURVE_SELECT} WHERE curves.id = ? AND curves.play_date <= ?`,
    [Number.parseInt(id, 10), rules.todayDate()]
  );
  return curves[0];
}

async function findPlay(userId, curveId) {
  const plays = await all('SELECT * FROM plays WHERE user_id = ? AND curve_id = ?', [userId, curveId]);
  return plays[0];
}

async function openPlay(userId, curve) {
  const earlier = await all(`
    SELECT curves.slot
    FROM curves
    LEFT JOIN plays ON plays.curve_id = curves.id AND plays.user_id = ?
    WHERE curves.play_date = ? AND curves.slot < ?
      AND (plays.id IS NULL OR plays.status = 'playing')
  `, [userId, curve.play_date, curve.slot]);
  if (earlier.length > 0) return { error: 'Finish the earlier curves first.' };

  await run('INSERT OR IGNORE INTO plays (user_id, curve_id) VALUES (?, ?)', [userId, curve.id]);
  const play = await findPlay(userId, curve.id);
  if (play.status !== 'playing') return { error: "You've already finished this curve." };
  return { play };
}

// Anyone can start again as a new guest, so today's answer waits until they log in or the day is over.
function forPlayer(reply, curve, player) {
  if (!reply.finished) return reply;
  if (player?.isGuest && curve.play_date === rules.todayDate()) {
    const { curve: _curve, typeName, formula, asymptotes, ...rest } = reply;
    return { ...rest, asymptotes: [], keptBack: true };
  }
  return { ...reply, formulaMath: formulaMath(curve, true) };
}

async function savedState(player, curve) {
  const play = await findPlay(player.id, curve.id);
  if (!play) return null;

  const saved = {
    attempts: play.attempts,
    shape: play.hints > 0 ? rules.shapeOf(curve) : null,
    dots: rules.hintDots(curve).slice(0, Math.max(0, play.hints - 1)),
    result: null,
    last: null
  };
  if (play.status !== 'playing') {
    const result = rules.revealed(curve, play.accuracy, play.status === 'found', play.attempts, play.hints);
    saved.result = forPlayer(result, curve, player);
  }
  const attempts = await all('SELECT drawing FROM attempts WHERE play_id = ? ORDER BY number DESC LIMIT 1', [play.id]);
  if (attempts.length > 0) {
    const strokes = JSON.parse(attempts[0].drawing);
    const marked = rules.judge(strokes, curve);
    saved.last = { strokes, levels: marked.levels, nudges: marked.nudges, missed: marked.missed, missedRows: marked.missedRows };
  }
  return saved;
}

function settings() {
  return {
    limit: rules.LIMIT,
    maxAttempts: rules.MAX_ATTEMPTS,
    maxHints: rules.MAX_HINTS,
    topScore: rules.TOP_SCORE,
    attemptPenalty: rules.ATTEMPT_PENALTY,
    hintPenalty: rules.HINT_PENALTY,
    shortestStroke: rules.SHORTEST_STROKE,
    mostPoints: rules.MOST_POINTS
  };
}

async function sendDay(request, response, date) {
  const curves = await rules.curvesFor(date);
  const list = [];
  for (const curve of curves) {
    list.push({
      id: curve.id,
      slot: curve.slot,
      strokesPerAttempt: rules.pieces(curve),
      ink: rules.inkFor(curve),
      exits: rules.exits(curve),
      saved: request.player ? await savedState(request.player, curve) : null
    });
  }

  response.json({ date, today: date === rules.todayDate(), ...settings(), curves: list });
}

app.get('/api/today', route((request, response) => sendDay(request, response, rules.todayDate())));

app.get('/api/day/:date', route(async (request, response) => {
  const { date } = request.params;
  if (date !== rules.todayDate() && !rules.pastDates().includes(date)) {
    return response.status(404).json({ error: 'That day is not available.' });
  }
  return sendDay(request, response, date);
}));

app.get('/api/days', route(async (request, response) => {
  const dates = rules.pastDates();
  const played = request.player ? await all(`
    SELECT curves.play_date AS date, COUNT(*) AS finished, SUM(plays.score) AS points
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    WHERE plays.user_id = ? AND plays.status != 'playing' AND curves.play_date >= ?
    GROUP BY curves.play_date
  `, [request.player.id, dates[dates.length - 1]]) : [];
  response.json({
    days: dates.map((date) => {
      const row = played.find((item) => item.date === date);
      return { date, finished: row ? row.finished : 0, points: row ? row.points : 0 };
    })
  });
}));

app.get('/api/endless', route(async (request, response) => {
  const asked = Number.parseInt(request.query.slot, 10);
  const slot = [1, 2, 3].includes(asked) ? asked : crypto.randomInt(1, 4);
  const seed = crypto.randomInt(1, 2000000000);
  const curve = rules.curveFromSeed(seed, slot);

  response.json({
    date: null,
    ...settings(),
    curves: [{
      id: `r${seed}s${slot}`,
      slot,
      strokesPerAttempt: rules.pieces(curve),
      ink: rules.inkFor(curve),
      exits: rules.exits(curve),
      saved: null
    }]
  });
}));

app.post('/api/curves/:id/attempts', route(async (request, response) => {
  let { attempt, hints } = request.body;

  if (!rules.validDrawing(request.body.drawing)) {
    return response.status(400).json({ error: "That drawing didn't come through properly. Try again." });
  }
  const drawing = rules.thinned(request.body.drawing);
  const curve = await findCurve(request.params.id);
  if (!curve) return response.status(404).json({ error: "We couldn't find that curve." });
  if (drawing.length > rules.pieces(curve)) {
    return response.status(400).json({ error: 'Too many strokes for this curve.' });
  }

  if (rules.inkUsed(drawing) > rules.inkFor(curve) * 1.05) {
    return response.status(400).json({ error: 'That drawing used more ink than you have.' });
  }

  let play = null;
  if (!curve.endless) {
    await auth.ensurePlayer(request, response);
    const opened = await openPlay(request.player.id, curve);
    if (opened.error) return response.status(409).json({ error: opened.error });
    play = opened.play;
    attempt = play.attempts + 1;
    hints = play.hints;
  } else {
    if (!Number.isInteger(attempt) || attempt < 1 || attempt > rules.MAX_ATTEMPTS) {
      return response.status(400).json({ error: "That attempt didn't work. Try reloading the page." });
    }
    if (!Number.isInteger(hints) || hints < 0 || hints > rules.MAX_HINTS) {
      return response.status(400).json({ error: 'Something went wrong with that hint. Try reloading the page.' });
    }
  }

  const reply = rules.markAttempt(drawing, curve, attempt, hints);

  if (play) {
    await run(
      'INSERT INTO attempts (play_id, number, drawing, accuracy) VALUES (?, ?, ?, ?)',
      [play.id, attempt, JSON.stringify(drawing), reply.accuracy]
    );
    if (reply.finished) {
      await run(
        `UPDATE plays
         SET attempts = ?, status = ?, accuracy = ?, score = ?, finished_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [attempt, reply.found ? 'found' : 'failed', reply.accuracy, reply.score, play.id]
      );
    } else {
      await run('UPDATE plays SET attempts = ? WHERE id = ?', [attempt, play.id]);
    }
  }
  response.json(forPlayer(reply, curve, request.player));
}));

app.post('/api/curves/:id/hint', route(async (request, response) => {
  const curve = await findCurve(request.params.id);
  if (!curve) return response.status(404).json({ error: "We couldn't find that curve." });

  let { number } = request.body;
  let play = null;
  if (!curve.endless) {
    await auth.ensurePlayer(request, response);
    const opened = await openPlay(request.player.id, curve);
    if (opened.error) return response.status(409).json({ error: opened.error });
    play = opened.play;
    number = play.hints + 1;
  }
  if (!Number.isInteger(number) || number < 1 || number > rules.MAX_HINTS) {
    return response.status(400).json({ error: "You've used all your hints for this curve." });
  }

  if (play) await run('UPDATE plays SET hints = ? WHERE id = ?', [number, play.id]);
  response.json(rules.hintFor(curve, number));
}));

app.get('/api/types', route(async (_request, response) => {
  response.json(await all('SELECT id, name, difficulty, description FROM curve_types ORDER BY id'));
}));

app.get('/api/history', auth.requireUser, route(async (request, response) => {
  const slot = Number.parseInt(request.query.slot, 10);
  const type = Number.parseInt(request.query.type, 10);
  const status = request.query.status;
  const sortOptions = {
    newest: 'curves.play_date DESC, curves.slot ASC',
    oldest: 'curves.play_date ASC, curves.slot ASC',
    best: 'plays.score DESC, curves.play_date DESC',
    worst: 'plays.score ASC, curves.play_date DESC',
    attempts: 'plays.attempts ASC, plays.score DESC'
  };
  const orderBy = sortOptions[request.query.sort] || sortOptions.newest;

  const conditions = ['plays.user_id = ?', "plays.status != 'playing'"];
  const values = [request.user.id];
  if ([1, 2, 3].includes(slot)) {
    conditions.push('curves.slot = ?');
    values.push(slot);
  }
  if (Number.isInteger(type)) {
    conditions.push('(curves.type_id = ? OR curves.extra_type_id = ?)');
    values.push(type, type);
  }
  if (['found', 'failed'].includes(status)) {
    conditions.push('plays.status = ?');
    values.push(status);
  }

  const rows = await all(`
    SELECT curves.play_date, curves.slot,
           curves.type_id, curves.a, curves.b, curves.c,
           curves.extra_type_id, curves.extra_a, curves.extra_b, curves.extra_c,
           curve_types.name AS type_name, extras.name AS extra_name,
           plays.status, plays.attempts, plays.hints, plays.accuracy, plays.score
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    INNER JOIN curve_types ON curve_types.id = curves.type_id
    LEFT JOIN curve_types AS extras ON extras.id = curves.extra_type_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT 200
  `, values);

  response.json(rows.map((row) => ({
    date: row.play_date,
    slot: row.slot,
    typeIds: [row.type_id, row.extra_type_id].filter(Boolean),
    typeName: rules.kindName(row),
    formula: rules.describe(row),
    formulaMath: formulaMath(row, false),
    status: row.status,
    attempts: row.attempts,
    hints: row.hints,
    accuracy: row.accuracy,
    score: row.score
  })));
}));

function countStreaks(dates, today) {
  const dayNumbers = dates.map((date) => Math.floor(Date.parse(date) / 86400000));
  const todayNumber = Math.floor(Date.parse(today) / 86400000);
  let best = 0;
  let run = 0;
  let current = 0;

  dayNumbers.forEach((day, index) => {
    run = index > 0 && dayNumbers[index - 1] - day === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    if (index === run - 1 && todayNumber - dayNumbers[0] <= 1) current = run;
  });
  return { current, best };
}

app.get('/api/stats', auth.requireUser, route(async (request, response) => {
  const userId = request.user.id;

  const totals = await all(`
    SELECT COUNT(*) AS played,
           COALESCE(SUM(plays.status = 'found'), 0) AS found,
           COALESCE(SUM(plays.score), 0) AS points,
           ROUND(AVG(plays.score)) AS average_score,
           MAX(plays.score) AS best_score,
           ROUND(AVG(plays.attempts), 1) AS average_attempts,
           COALESCE(SUM(plays.hints), 0) AS hints,
           COUNT(DISTINCT curves.play_date) AS days
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    WHERE plays.user_id = ? AND plays.status != 'playing'
  `, [userId]);

  const bestDay = await all(`
    SELECT curves.play_date AS date, SUM(plays.score) AS points
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    WHERE plays.user_id = ? AND plays.status != 'playing'
    GROUP BY curves.play_date
    ORDER BY points DESC, curves.play_date DESC
    LIMIT 1
  `, [userId]);

  const byDifficulty = await all(`
    SELECT curves.slot,
           COUNT(*) AS played,
           SUM(plays.status = 'found') AS found,
           ROUND(AVG(plays.score)) AS average_score,
           ROUND(AVG(plays.attempts), 1) AS average_attempts
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    WHERE plays.user_id = ? AND plays.status != 'playing'
    GROUP BY curves.slot
    ORDER BY curves.slot
  `, [userId]);

  const byType = await all(`
    SELECT curve_types.name,
           COUNT(plays.id) AS played,
           SUM(plays.status = 'found') AS found,
           ROUND(AVG(plays.score)) AS average_score,
           MAX(plays.score) AS best_score
    FROM curve_types
    INNER JOIN curves ON curves.type_id = curve_types.id
    INNER JOIN plays ON plays.curve_id = curves.id
    WHERE plays.user_id = ? AND plays.status != 'playing'
    GROUP BY curve_types.id
    HAVING COUNT(plays.id) > 0
    ORDER BY average_score DESC
  `, [userId]);

  const days = await all(`
    SELECT DISTINCT curves.play_date AS date
    FROM plays
    INNER JOIN curves ON curves.id = plays.curve_id
    WHERE plays.user_id = ? AND plays.status != 'playing'
      AND date(plays.finished_at, 'localtime') <= date(curves.play_date, '+1 day')
    ORDER BY curves.play_date DESC
  `, [userId]);

  response.json({
    totals: totals[0],
    bestDay: bestDay[0] || null,
    streak: countStreaks(days.map((row) => row.date), rules.todayDate()),
    byDifficulty,
    byType
  });
}));

app.use('/api', (_request, response) => {
  response.status(404).json({ error: "We couldn't find that page." });
});

app.use((error, _request, response, _next) => {
  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Something went wrong sending that. Try again.' });
  }
  if (error.type === 'entity.too.large') {
    return response.status(413).json({ error: 'That drawing has too much detail. Try a simpler line.' });
  }
  if (error.code === 'SQLITE_CONSTRAINT') {
    return response.status(409).json({ error: 'That was sent twice. Reload the page to see where you are.' });
  }
  console.error(error);
  response.status(500).json({ error: 'Something went wrong on our end. Try again.' });
});

initialiseDatabase()
  .then(() => auth.clearExpired())
  .then(() => rules.fillHistory())
  .then(() => app.listen(port, () => console.log(`Close Enough running at http://localhost:${port}`)))
  .catch((error) => {
    console.error('Database setup failed:', error);
    process.exitCode = 1;
  });
