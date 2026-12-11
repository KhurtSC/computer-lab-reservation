import express from 'express';
import helmet from 'helmet';
import { loadUser } from './middleware/auth.js';
import { logRequests } from './middleware/logRequests.js';
import { guardPages } from './middleware/pageGuard.js';
import { authRoutes } from './routes/authRoutes.js';
import { computerRoutes } from './routes/computerRoutes.js';
import { issueRoutes } from './routes/issueRoutes.js';
import { reservationRoutes } from './routes/reservationRoutes.js';
import { holidayRoutes } from './routes/holidayRoutes.js';
import { log } from './utils/logger.js';

export const app = express();

// Render receives HTTPS and passes the request on. This makes req.secure correct.
app.set('trust proxy', 1);

// Security headers. upgradeInsecureRequests is off because it would break
// opening the app from a phone with http://<your computer's address>:3000.
app.use(helmet({
  contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
}));
app.use(logRequests);
app.use(express.json());
// Must come before express.static, which would otherwise send the page straight away.
app.use(guardPages);
app.use(express.static('public', { extensions: ['html'] }));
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
  if (status === 500) {
    console.error(err);
    log(`ERROR ${req.method} ${req.originalUrl} ${err.stack}`);
  }
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});
