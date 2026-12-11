import { requireEnv } from './utils/env.js'; // first, because it loads .env
import { app } from './app.js';
import { setComputerStore } from './controllers/computerController.js';
import { setIssueStore } from './controllers/issueController.js';
import { setReservationStore } from './controllers/reservationController.js';
import { createPgAccountStore } from './db/accountStore.pg.js';
import { createPgComputerStore } from './db/computerStore.js';
import { createPgIssueStore } from './db/issueStore.pg.js';
import { pool } from './db/pool.js';
import { createPgStore } from './db/reservationStore.pg.js';
import { setAccountStore } from './services/accountService.js';

requireEnv('SESSION_SECRET'); // stop now instead of failing at the first login
delete process.env.FAKE_LOGIN; // the header login is for the tests only

// Use the database here and not in app.js, because the tests import app.js.
setAccountStore(createPgAccountStore(pool));
setComputerStore(createPgComputerStore(pool));
setIssueStore(createPgIssueStore(pool));
setReservationStore(createPgStore(pool));

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
