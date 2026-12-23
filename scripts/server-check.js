const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sqlite3 = require('sqlite3');

process.env.DAILY_SECRET = 'server-check';
const rules = require('../src/rules');

const PORT = 3124;
const SITE = `http://localhost:${PORT}`;
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'close-enough-server-'));
const file = path.join(folder, 'check.db');
const today = [1, 2, 3].map((slot) => rules.makeCurve(rules.todayDate(), slot));
const PASSWORD = 'a long enough password';
const failures = [];
let server;

function startServer(env = {}) {
  return new Promise((resolve, reject) => {
    let log = '';
    server = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], {
      env: { ...process.env, PORT: String(PORT), DATABASE_PATH: file, ...env }
    });
    server.stdout.on('data', (data) => { if (String(data).includes('running at')) resolve(); });
    server.stderr.on('data', (data) => { log += data; });
    server.on('exit', () => reject(new Error(log)));
  });
}

function stopServer() {
  return new Promise((resolve) => {
    if (server.exitCode !== null) return resolve();
    server.on('exit', resolve);
    server.kill();
  });
}

function sql(text) {
  return new Promise((resolve, reject) => {
    const database = new sqlite3.Database(file);
    database.all(text, (error, rows) => database.close(() => (error ? reject(error) : resolve(rows))));
  });
}

function browser() {
  let cookie = '';
  const call = async (method, url, body) => {
    const response = await fetch(SITE + url, {
      method, headers: { 'Content-Type': 'application/json', cookie }, body: body && JSON.stringify(body)
    });
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: response.status, set, ...(response.status === 204 ? {} : { data: await response.json() }) };
  };
  return {
    get: (url) => call('GET', url),
    post: (url, body = {}) => call('POST', url, body),
    signUp: (username) => call('POST', '/api/signup', { username, password: PASSWORD }),
    logIn: (username) => call('POST', '/api/login', { username, password: PASSWORD })
  };
}

const JUNK = [[[-9, -9.9], [-7, -9.9]]];

function perfect(curve) {
  const strokes = [];
  let stroke = null;
  rules.visibleCurve(curve).forEach((output, column) => {
    if (output === null) stroke = null;
    else {
      if (!stroke) strokes.push(stroke = []);
      stroke.push([Math.round(rules.inputFor(column) * 100) / 100, output]);
    }
  });
  return strokes.filter((item) => item.length > 1).slice(0, rules.pieces(curve));
}

async function ids() {
  return (await browser().get('/api/today')).data.curves.map((curve) => curve.id);
}

const attempt = (who, id, drawing, extra = {}) => who.post(`/api/curves/${id}/attempts`, { drawing, ...extra });
const saved = async (who) => (await who.get('/api/today')).data.curves.map((curve) => curve.saved);

async function check(name, test) {
  try {
    await test();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`FAIL  ${name}\n      ${String(error.message).split('\n')[0]}`);
  }
}

async function main() {
  await startServer();
  const [easy, medium, hard] = await ids();

  await check('claiming to be on the last attempt does not end the curve', async () => {
    const reply = await attempt(browser(), easy, JUNK, { attempt: 5, hints: 0 });
    assert.strictEqual(reply.data.finished, false);
  });

  await check("a guest who uses every attempt is not sent today's answer", async () => {
    const guest = browser();
    let reply;
    for (let count = 0; count < 5; count += 1) reply = await attempt(guest, easy, JUNK, { attempt: 1, hints: 0 });
    assert.strictEqual(reply.data.finished, true);
    const text = JSON.stringify([reply.data, await saved(guest)]);
    for (const secret of ['formula', 'typeName', '"curve":[']) assert.ok(!text.includes(secret), `${secret} was sent`);
    assert.strictEqual(reply.data.keptBack, true);
  });

  await check('a guest cannot leave hints or attempts out of their score', async () => {
    const guest = browser();
    await guest.post(`/api/curves/${easy}/hint`, { number: 1 });
    await attempt(guest, easy, JUNK, { attempt: 1, hints: 0 });
    const reply = await attempt(guest, easy, perfect(today[0]), { attempt: 1, hints: 0 });
    assert.strictEqual(reply.data.score, 750);
  });

  await check('a guest cannot skip ahead', async () => {
    assert.strictEqual((await attempt(browser(), hard, JUNK, { attempt: 1, hints: 0 })).status, 409);
  });

  await check('a guest still sees the answer on a past day', async () => {
    const guest = browser();
    const past = (await guest.get(`/api/day/${rules.pastDates()[0]}`)).data.curves[0].id;
    let reply;
    for (let count = 1; count <= 5; count += 1) reply = await attempt(guest, past, JUNK, { attempt: count, hints: 0 });
    assert.ok(reply.data.formula);
  });

  await check('signing up partway through a day keeps what the guest did', async () => {
    const guest = browser();
    await attempt(guest, easy, perfect(today[0]), { attempt: 1, hints: 0 });
    await attempt(guest, medium, JUNK, { attempt: 1, hints: 0 });
    assert.strictEqual((await guest.signUp('halfway')).status, 201);
    const [first, second] = await saved(guest);
    assert.strictEqual(first?.result?.score, 1000);
    assert.ok(first.result.formula, 'and now they can see the answer');
    assert.strictEqual(second?.attempts, 1);
  });

  await check('logging in moves a finished guest run onto a barely started account', async () => {
    const player = browser();
    await player.signUp('twodevices');
    await attempt(player, easy, JUNK);
    const guest = browser();
    await attempt(guest, easy, perfect(today[0]), { attempt: 1, hints: 0 });
    await attempt(guest, medium, perfect(today[1]), { attempt: 1, hints: 0 });
    await guest.logIn('twodevices');
    const [first, second] = await saved(guest);
    assert.strictEqual(first.result?.score, 900, 'the attempt made on the account still counts');
    assert.strictEqual(second?.result?.score, 1000);
  });

  await check('a guest run cannot replace a curve the account already finished', async () => {
    const player = browser();
    await player.signUp('alreadydone');
    for (let count = 0; count < 5; count += 1) await attempt(player, easy, JUNK);
    const guest = browser();
    await attempt(guest, easy, perfect(today[0]), { attempt: 1, hints: 0 });
    await guest.logIn('alreadydone');
    assert.strictEqual((await saved(guest))[0].result.score, 0);
  });

  await check('a guest is not treated as logged in', async () => {
    const guest = browser();
    await attempt(guest, easy, JUNK, { attempt: 1, hints: 0 });
    assert.strictEqual((await guest.get('/api/me')).data.user, null);
    assert.strictEqual((await guest.get('/api/stats')).status, 401);
  });

  await check('wrong passwords are cut off, but other accounts can still log in', async () => {
    await browser().signUp('careful');
    await browser().signUp('neighbour');
    const tries = await Promise.all(Array.from({ length: 15 }, () => (
      browser().post('/api/login', { username: 'careful', password: 'wrong' })
    )));
    assert.strictEqual(tries.filter((reply) => reply.status === 401).length, 10);
    assert.strictEqual(tries.filter((reply) => reply.status === 429).length, 5);
    assert.strictEqual((await browser().logIn('neighbour')).status, 200);
  });

  const plays = async () => (await sql('SELECT COUNT(*) AS count FROM plays'))[0].count;
  const before = await plays();
  await stopServer();

  await check('a version 10 database is upgraded without losing anything', async () => {
    const columns = await sql('PRAGMA table_info(users)');
    if (columns.some((column) => column.name === 'is_guest')) await sql('ALTER TABLE users DROP COLUMN is_guest');
    await sql('PRAGMA user_version = 10');
    await startServer({ NODE_ENV: 'production' });
    assert.strictEqual(await plays(), before);
    assert.ok((await sql('PRAGMA table_info(users)')).some((column) => column.name === 'is_guest'));
  });

  await check('the session cookie is secure in production', async () => {
    assert.match((await browser().signUp('securecookie')).set, /; Secure/);
  });
  await stopServer();

  await check('a database version it does not know is left alone', async () => {
    for (const version of [9, 99]) {
      await sql(`PRAGMA user_version = ${version}`);
      await startServer().then(() => null, () => null);
      await stopServer();
      assert.strictEqual(await plays(), before, `version ${version} kept its plays`);
      assert.strictEqual((await sql('PRAGMA user_version'))[0].user_version, version);
    }
  });
}

main().catch((error) => failures.push(error.message)).finally(async () => {
  await stopServer();
  fs.rmSync(folder, { recursive: true, force: true });
  if (failures.length > 0) {
    console.error(`${failures.length} server checks failed.`, failures);
    process.exitCode = 1;
  } else console.log('All server checks passed.');
});
