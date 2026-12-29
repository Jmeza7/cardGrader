import { DB_PATH } from '../config.ts';
import { openDb } from '../db.ts';
import { generateSeedData } from './generate.ts';
import { loadSeedData } from './load.ts';

const db = openDb(DB_PATH);
const data = generateSeedData();
loadSeedData(db, data);
db.close();
console.log(
  `Database reset with ${data.sets.length} sets, ${data.cards.length} cards, ` +
    `${data.copies.length} copies and ${data.sales.length} sales: ${DB_PATH}`,
);
