import path from 'node:path';
import { app } from './app.js';
import { openDatabase } from './db/database.js';
import { DATABASE_FILE, PORT } from './utils/config.js';
import { setLogFile } from './utils/logger.js';

// This is not in app.js, because the tests import that file
// and must not use the real database or log file.
openDatabase(DATABASE_FILE);
await setLogFile(path.join(import.meta.dirname, '..', 'logs', 'app.log'));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
