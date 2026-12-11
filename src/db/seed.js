// npm run seed: adds the sample data to the real database file.
// npm start runs this first, so a new copy of the app always has data.
import { DATABASE_FILE } from '../utils/config.js';
import { openDatabase } from './database.js';
import { countRecords, seed } from './seedData.js';

openDatabase(DATABASE_FILE);
const added = await seed();
console.log(added ? 'Sample data added.' : 'The database already has data, so nothing was added.');
console.table(countRecords());
