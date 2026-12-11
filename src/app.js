import express from 'express';
import { fakeUser } from './middleware/auth.js';
import { issueRoutes } from './routes/issueRoutes.js';
import { reservationRoutes } from './routes/reservationRoutes.js';
import { holidayRoutes } from './routes/holidayRoutes.js';

export const app = express();

app.use(express.json());
app.use(express.static('public', { extensions: ['html'] }));
app.use(fakeUser);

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