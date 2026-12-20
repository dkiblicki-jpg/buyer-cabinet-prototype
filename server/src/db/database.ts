import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS orders (
    number TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    currency TEXT NOT NULL,
    scenario TEXT NOT NULL CHECK (scenario IN ('received', 'matching', 'proposal', 'in_progress')),
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payers (
    order_number TEXT PRIMARY KEY REFERENCES orders(number) ON DELETE CASCADE,
    name TEXT NOT NULL,
    inn TEXT NOT NULL,
    kpp TEXT NOT NULL,
    address TEXT NOT NULL,
    email TEXT NOT NULL,
    is_fictional INTEGER NOT NULL,
    note TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
    id INTEGER NOT NULL,
    client_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit TEXT NOT NULL,
    base_supplier_name TEXT,
    base_supplier_sku TEXT,
    base_unit_price_kopecks INTEGER,
    base_line_total_kopecks INTEGER,
    base_shipping_eta TEXT,
    completion_supplier_name TEXT,
    completion_supplier_sku TEXT,
    completion_unit_price_kopecks INTEGER,
    completion_line_total_kopecks INTEGER,
    completion_shipping_eta TEXT,
    PRIMARY KEY (order_number, id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    order_number TEXT PRIMARY KEY REFERENCES orders(number) ON DELETE CASCADE,
    state TEXT NOT NULL CHECK (state IN ('not_issued', 'preliminary', 'awaiting_payment', 'paid')),
    paid_at TEXT
  );

  CREATE TABLE IF NOT EXISTS stage_events (
    order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
    stage TEXT NOT NULL CHECK (stage IN ('received', 'matching', 'proposal', 'in_progress')),
    occurred_at TEXT NOT NULL,
    PRIMARY KEY (order_number, stage)
  );

  CREATE TABLE IF NOT EXISTS invoices (
    order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('preliminary', 'final')),
    number TEXT NOT NULL,
    created_at TEXT NOT NULL,
    is_training INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (order_number, kind)
  );

  PRAGMA user_version = 1;
`;

export function openDatabase(databasePath: string): DatabaseSync {
  if (databasePath !== ':memory:') {
    mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA foreign_keys = ON;');
  if (databasePath !== ':memory:') {
    database.exec('PRAGMA journal_mode = WAL;');
  }
  database.exec(SCHEMA_SQL);
  return database;
}

export function inTransaction<T>(database: DatabaseSync, callback: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
