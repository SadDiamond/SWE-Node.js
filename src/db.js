const fs = require('node:fs/promises');
const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();

const databasePath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'app.db');
const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');

let database;

function getDatabase() {
  if (database) return database;
  database = new sqlite3.Database(databasePath);
  database.run('PRAGMA foreign_keys = ON');
  return database;
}

function run(sql, parameters = []) {
  return new Promise((resolve, reject) => {
    getDatabase().run(sql, parameters, function onRun(error) {
      if (error) return reject(error);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function all(sql, parameters = []) {
  return new Promise((resolve, reject) => {
    getDatabase().all(sql, parameters, (error, rows) => {
      if (error) return reject(error);
      resolve(rows);
    });
  });
}

const OLDEST_VERSION = 10;

// Each one moves the database up by a version. Add new ones to the end and make the same change in schema.sql.
const MIGRATIONS = [
  'ALTER TABLE users ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0 CHECK (is_guest IN (0, 1))'
];

const SCHEMA_VERSION = OLDEST_VERSION + MIGRATIONS.length;

function exec(sql) {
  return new Promise((resolve, reject) => {
    getDatabase().exec(sql, (error) => (error ? reject(error) : resolve()));
  });
}

async function initialiseDatabase() {
  await fs.mkdir(path.dirname(databasePath), { recursive: true });

  const [{ user_version: version }] = await all('PRAGMA user_version');
  if (version !== 0) {
    if (version < OLDEST_VERSION || version > SCHEMA_VERSION) {
      throw new Error(`${databasePath} is version ${version}, but this code only knows versions ${OLDEST_VERSION} to ${SCHEMA_VERSION}. Nothing in it was changed.`);
    }
    for (let next = version; next < SCHEMA_VERSION; next += 1) {
      await exec(`BEGIN; ${MIGRATIONS[next - OLDEST_VERSION]}; PRAGMA user_version = ${next + 1}; COMMIT;`);
    }
  }

  await exec(await fs.readFile(schemaPath, 'utf8'));
  await run(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

module.exports = { all, initialiseDatabase, run };
