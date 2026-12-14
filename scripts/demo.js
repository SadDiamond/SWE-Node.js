const auth = require('../src/auth');
const { all, initialiseDatabase, run } = require('../src/db');
const rules = require('../src/rules');

const username = (process.argv[2] || 'demo').toLowerCase();
const password = process.argv[3] || 'demo1234';
const DAYS = 30;
const SKIPPED = new Set([11, 12, 19, 24]);

let seed = 20261214;
function random() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}

function traced(curve, offset, wobble, stretch) {
  const strokes = [];
  for (const branch of rules.visibleBranches(curve)) {
    let stroke = [];
    branch.forEach((output, column) => {
      const point = output === null ? null : [
        rules.inputFor(column),
        output * stretch + offset + (random() - 0.5) * wobble
      ];
      if (point && Math.abs(point[1]) <= rules.LIMIT && column % 3 === 0) {
        stroke.push([Math.round(point[0] * 100) / 100, Math.round(point[1] * 100) / 100]);
      } else if (!point || Math.abs(point[1]) > rules.LIMIT) {
        if (stroke.length > 1) strokes.push(stroke);
        stroke = [];
      }
    });
    if (stroke.length > 1) strokes.push(stroke);
  }
  return strokes.slice(0, Math.max(1, rules.pieces(curve)));
}

async function playCurve(userId, curve, date, skill) {
  const hints = random() < 0.25 ? 1 + Math.floor(random() * 2) : 0;
  const stubborn = random() < 0.06 + curve.slot * 0.08;
  await run('INSERT INTO plays (user_id, curve_id, hints, started_at) VALUES (?, ?, ?, ?)',
    [userId, curve.id, hints, `${date} 05:00:00`]);
  const [play] = await all('SELECT id FROM plays WHERE user_id = ? AND curve_id = ?', [userId, curve.id]);

  for (let attempt = 1; attempt <= rules.MAX_ATTEMPTS; attempt += 1) {
    const miss = stubborn ? 2.5 + random() : (3.2 - skill * 2.5) / attempt;
    const offset = (random() < 0.5 ? -1 : 1) * miss * (0.5 + random());
    const drawing = traced(curve, offset, 0.15 + miss * 0.2, stubborn ? 1.6 : 1);
    if (drawing.length === 0) continue;
    const reply = rules.markAttempt(drawing, curve, attempt, hints);
    await run('INSERT INTO attempts (play_id, number, drawing, accuracy, created_at) VALUES (?, ?, ?, ?, ?)',
      [play.id, attempt, JSON.stringify(drawing), reply.accuracy, `${date} 05:${String(attempt * 3).padStart(2, '0')}:00`]);
    if (reply.finished) {
      await run(
        `UPDATE plays SET attempts = ?, status = ?, accuracy = ?, score = ?, finished_at = ? WHERE id = ?`,
        [attempt, reply.found ? 'found' : 'failed', reply.accuracy, reply.score, `${date} 05:20:00`, play.id]
      );
      return reply;
    }
  }
  await run(
    `UPDATE plays SET attempts = ?, status = 'failed', accuracy = 0, score = 0, finished_at = ? WHERE id = ?`,
    [rules.MAX_ATTEMPTS, `${date} 05:20:00`, play.id]
  );
  return { found: false };
}

async function main() {
  await initialiseDatabase();
  let [user] = await all('SELECT id FROM users WHERE username = ?', [username]);
  if (user) {
    await run('DELETE FROM attempts WHERE play_id IN (SELECT id FROM plays WHERE user_id = ?)', [user.id]);
    await run('DELETE FROM plays WHERE user_id = ?', [user.id]);
  } else {
    const salt = auth.newSalt();
    const display = username.charAt(0).toUpperCase() + username.slice(1);
    const made = await run(
      'INSERT INTO users (username, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?)',
      [username, display, await auth.hashPassword(password, salt), salt]
    );
    user = { id: made.id };
  }

  const dates = rules.pastDates().slice(0, DAYS);
  let found = 0;
  let played = 0;
  for (const [index, date] of dates.entries()) {
    if (SKIPPED.has(index)) continue;
    const curves = await rules.curvesFor(date);
    for (const curve of curves) {
      const skill = Math.min(1, 0.45 + (DAYS - index) / DAYS * 0.4 + random() * 0.25 - curve.slot * 0.08);
      const reply = await playCurve(user.id, curve, date, skill);
      if (reply) {
        played += 1;
        if (reply.found) found += 1;
      }
    }
  }
  console.log(`Gave ${username} ${played} finished curves over the last ${DAYS} days (${found} found).`);
  console.log(`Log in as ${username} with the password ${password}. Today's curves are left for you to play.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
