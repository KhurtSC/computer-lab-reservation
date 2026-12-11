// Temporary. Runs Part B before its routes are mounted in src/app.js.
// Start it with: node dev/part-b-server.js
// Delete this file when src/app.js mounts the routes.
import express from 'express';
import { app as realApp } from '../src/app.js';
import { fakeUser } from '../src/middleware/auth.js';
import { holidayRoutes } from '../src/routes/holidayRoutes.js';
import { reservationRoutes } from '../src/routes/reservationRoutes.js';

process.env.FAKE_LOGIN = 'true';
const port = 3001;
const app = express();

app.use(express.json());
app.use(fakeUser);
app.use('/api/reservations', reservationRoutes);
app.use('/api/holidays', holidayRoutes);
app.use(realApp); // pages, issues and the 404 answer

// Same as the error handler in src/app.js
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

app.listen(port, () => {
  console.log(`Part B running on http://localhost:${port}`);
});
