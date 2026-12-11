import express from 'express';
import helmet from 'helmet';
import { fakeUser, loadUser } from './middleware/auth.js';
import { createLogger } from './middleware/logger.js';
import { authRoutes } from './routes/authRoutes.js';
import { computerRoutes } from './routes/computerRoutes.js';
import { issueRoutes } from './routes/issueRoutes.js';
import { reservationRoutes } from './routes/reservationRoutes.js';
import { holidayRoutes } from './routes/holidayRoutes.js';

export const app = express();

// Middleware runs from top to bottom, before the routes.
app.use(createLogger());
app.use(
  helmet({
    // Off so the pages also load over plain http, such as on a phone in local testing.
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  })
);
app.use(express.json());
app.use(express.static('public', { extensions: ['html'] }));
app.use(fakeUser);
app.use(loadUser);

app.use('/api/auth', authRoutes);
app.use('/api/computers', computerRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/holidays', holidayRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});
