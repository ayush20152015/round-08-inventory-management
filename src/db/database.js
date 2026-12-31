'use strict';

const Database = require('better-sqlite3');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS products (
    sku           TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    reorder_level INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS warehouses (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stock (
    sku       TEXT NOT NULL REFERENCES products (sku),
    warehouse TEXT NOT NULL REFERENCES warehouses (code),
    on_hand   INTEGER NOT NULL DEFAULT 0,
    reserved  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (sku, warehouse)
  );

  CREATE TABLE IF NOT EXISTS movements (
    id         INTEGER PRIMARY KEY,
    sku        TEXT NOT NULL,
    warehouse  TEXT NOT NULL,
    type       TEXT NOT NULL,
    quantity   INTEGER NOT NULL,
    balance    INTEGER NOT NULL,
    reference  TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id         INTEGER PRIMARY KEY,
    order_id   TEXT NOT NULL,
    status     TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reservation_lines (
    reservation_id INTEGER NOT NULL REFERENCES reservations (id),
    sku            TEXT NOT NULL,
    warehouse      TEXT NOT NULL,
    quantity       INTEGER NOT NULL
  );
`;

/** Opens the database and creates missing tables. Use ':memory:' for a temporary one. */
function openDatabase(file = ':memory:') {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

module.exports = { openDatabase };
