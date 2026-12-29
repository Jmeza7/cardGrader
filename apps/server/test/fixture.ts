import { openDb, type Db } from '../src/db.ts';

/** In-memory database with two sets and three cards. Card ids: 1, 2, 3. */
export function testDb(): Db {
  const db = openDb(':memory:');
  db.exec(`
    INSERT INTO sets (id, code, name, year, size) VALUES
      (1, 'AAA', 'First Set', 2020, 2),
      (2, 'BBB', 'Second Set', 2022, 1);
    INSERT INTO cards (id, set_id, number, name, rarity, print_run) VALUES
      (1, 1, 1, 'Plain Tester', 'common', NULL),
      (2, 1, 2, 'Shiny Tester', 'legendary', 250),
      (3, 2, 1, '100% Mock', 'rare', 5000);
  `);
  return db;
}
