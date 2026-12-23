const crypto = require('node:crypto');
const util = require('node:util');
const { all, run } = require('./db');

const SESSION_DAYS = 30;

const scrypt = util.promisify(crypto.scrypt);

async function hashPassword(password, salt) {
  return (await scrypt(password, salt, 64)).toString('hex');
}

function newSalt() {
  return crypto.randomBytes(16).toString('hex');
}

const NOBODY = { password_salt: newSalt(), password_hash: '0'.repeat(128) };

async function passwordMatches(password, user) {
  const account = user || NOBODY;
  const given = Buffer.from(await hashPassword(password, account.password_salt), 'hex');
  const stored = Buffer.from(account.password_hash, 'hex');
  return crypto.timingSafeEqual(given, stored) && Boolean(user);
}

function readCookie(request, name) {
  const cookies = (request.headers.cookie || '').split('; ');
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : '';
}

async function startSession(response, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'))`,
    [token, userId]
  );
  response.cookie('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || response.req.secure,
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
  });
}

async function endSession(request, response) {
  await run('DELETE FROM sessions WHERE token = ?', [readCookie(request, 'session')]);
  response.clearCookie('session');
}

async function loadUser(request, _response, next) {
  try {
    const token = readCookie(request, 'session');
    if (token) {
      const users = await all(`
        SELECT users.id, users.username, users.display_name, users.created_at, users.is_guest
        FROM sessions
        INNER JOIN users ON users.id = sessions.user_id
        WHERE sessions.token = ? AND sessions.expires_at > datetime('now')
      `, [token]);
      const player = users[0];
      if (player) {
        const isGuest = player.is_guest === 1;
        delete player.is_guest;
        if (!isGuest) request.user = player;
        request.player = { id: player.id, isGuest };
      }
    }
    next();
  } catch (error) {
    next(error);
  }
}

// Guests are players without a username or password, so their attempts are counted here and not in the browser.
async function ensurePlayer(request, response) {
  if (request.player) return;
  const made = await run(
    'INSERT INTO users (username, display_name, password_hash, password_salt, is_guest) VALUES (?, ?, ?, ?, 1)',
    [`guest-${crypto.randomBytes(7).toString('hex')}`, 'Guest', NOBODY.password_hash, NOBODY.password_salt]
  );
  await startSession(response, made.id);
  request.player = { id: made.id, isGuest: true };
}

async function clearExpired() {
  await run("DELETE FROM sessions WHERE expires_at <= datetime('now')");
  await run(`
    DELETE FROM users
    WHERE is_guest = 1 AND created_at < datetime('now', '-1 day') AND id NOT IN (SELECT user_id FROM sessions)
  `);
}

const LOGIN_WINDOW = 15 * 60 * 1000;
const TRIES_PER_ACCOUNT = 10;
const TRIES_PER_ADDRESS = 100;

// ponytail: kept in memory, so it resets on restart and isn't shared. Move it to the database if there's ever more than one server.
const loginTries = new Map();

function countTry(key, most) {
  const now = Date.now();
  if (loginTries.size > 10000) {
    for (const [old, tries] of loginTries) if (tries.until <= now) loginTries.delete(old);
  }
  let tries = loginTries.get(key);
  if (!tries || tries.until <= now) {
    tries = { count: 0, until: now + LOGIN_WINDOW };
    loginTries.set(key, tries);
  }
  tries.count += 1;
  return tries.count <= most;
}

function mayTryLogin(address, username) {
  return countTry(address, TRIES_PER_ADDRESS) && countTry(`${address} ${username}`, TRIES_PER_ACCOUNT);
}

function loginWorked(address, username) {
  loginTries.delete(`${address} ${username}`);
  const tries = loginTries.get(address);
  if (tries) tries.count -= 1;
}

function requireUser(request, response, next) {
  if (!request.user) return response.status(401).json({ error: 'Log in to do that.' });
  next();
}

module.exports = {
  clearExpired, endSession, ensurePlayer, hashPassword, loadUser, loginWorked, mayTryLogin, newSalt, passwordMatches,
  requireUser, startSession
};
