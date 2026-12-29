import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sets (
    id   INTEGER PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    year INTEGER NOT NULL,
    size INTEGER NOT NULL CHECK (size > 0)
  ) STRICT;

  CREATE TABLE IF NOT EXISTS cards (
    id        INTEGER PRIMARY KEY,
    set_id    INTEGER NOT NULL REFERENCES sets (id),
    number    INTEGER NOT NULL CHECK (number > 0),
    name      TEXT NOT NULL,
    rarity    TEXT NOT NULL CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
    print_run INTEGER CHECK (print_run > 0),
    UNIQUE (set_id, number)
  ) STRICT;

  CREATE TABLE IF NOT EXISTS copies (
    id                   INTEGER PRIMARY KEY,
    card_id              INTEGER NOT NULL REFERENCES cards (id),
    purchase_date        TEXT NOT NULL,
    purchase_price_cents INTEGER NOT NULL CHECK (purchase_price_cents >= 0),
    notes                TEXT NOT NULL DEFAULT '',
    centering            INTEGER CHECK (centering BETWEEN 1 AND 10),
    corners              INTEGER CHECK (corners BETWEEN 1 AND 10),
    edges                INTEGER CHECK (edges BETWEEN 1 AND 10),
    surface              INTEGER CHECK (surface BETWEEN 1 AND 10),
    -- A copy has either all four subgrades or none.
    CHECK ((centering IS NULL) = (corners IS NULL)
       AND (centering IS NULL) = (edges IS NULL)
       AND (centering IS NULL) = (surface IS NULL))
  ) STRICT;
  CREATE INDEX IF NOT EXISTS copies_by_card ON copies (card_id);

  CREATE TABLE IF NOT EXISTS sales (
    id          INTEGER PRIMARY KEY,
    card_id     INTEGER NOT NULL REFERENCES cards (id),
    date        TEXT NOT NULL,
    grade       INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 10),
    price_cents INTEGER NOT NULL CHECK (price_cents > 0)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS sales_by_card ON sales (card_id, date);
`;

/** Opens the database, creating the file and the tables when missing. */
export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);
  return db;
}

/** Runs `work` atomically: any error undoes all its changes. */
export function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
