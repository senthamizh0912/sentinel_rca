/**
 * SQLite singleton using node-sqlite3-wasm (pure JS, no native compilation needed).
 * Exposes a better-sqlite3-compatible shim so all server code works unchanged:
 *   db.prepare(sql).all(...params)
 *   db.prepare(sql).get(...params)
 *   db.prepare(sql).run(...params)
 *   db.exec(sql)
 *   db.transaction(fn)()
 *   db.pragma(str)
 */

const { Database: WasmDatabase } = require('node-sqlite3-wasm');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './sentinel.db';
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let _db = null;

// Normalise spread args or single-array args into one array
function normaliseParams(args) {
  if (args.length === 0) return undefined;
  if (args.length === 1 && Array.isArray(args[0])) return args[0].length ? args[0] : undefined;
  return args;
}

function wrapStmt(wasmStmt) {
  return {
    all(...args)  { return wasmStmt.all(normaliseParams(args)); },
    get(...args)  { return wasmStmt.get(normaliseParams(args)); },
    run(...args)  { return wasmStmt.run(normaliseParams(args)); },
  };
}

function wrapDb(raw) {
  return {
    prepare(sql) { return wrapStmt(raw.prepare(sql)); },
    exec(sql)    { raw.exec(sql); },
    pragma(str)  { raw.exec(`PRAGMA ${str};`); },
    transaction(fn) {
      return function (...args) {
        raw.exec('BEGIN');
        try {
          const result = fn(...args);
          raw.exec('COMMIT');
          return result;
        } catch (err) {
          raw.exec('ROLLBACK');
          throw err;
        }
      };
    },
    close() { raw.close(); },
  };
}

function getDb() {
  if (!_db) {
    const raw = new WasmDatabase(DB_PATH);
    _db = wrapDb(raw);
    _db.pragma('foreign_keys = ON');
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
    _db.exec(schema);
    console.log('Database initialized');
  }
  return _db;
}

module.exports = { getDb };
