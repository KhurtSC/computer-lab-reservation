import express from 'express';
import { randomUUID } from 'node:crypto';

const app = express();
const PORT = 4000;
const STATUSES = ['open', 'in-progress', 'resolved'];

// In-memory storage: data is lost when the server restarts
const issues = new Map();

app.use(express.json());

const isText = (value) => typeof value === 'string' && value.trim() !== '';

app.post('/api/issues', (req, res) => {
  const { computerId, category, description } = req.body ?? {};

  if (![computerId, category, description].every(isText)) {
    return res.status(400).json({
      error: 'computerId, category and description are required non-empty strings',
    });
  }

  const now = new Date().toISOString();
  const issue = {
    id: randomUUID(),
    computerId: computerId.trim(),
    category: category.trim(),
    description: description.trim(),
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };

  issues.set(issue.id, issue);
  res.status(201).json(issue);
});

app.put('/api/issues/:id', (req, res) => {
  const issue = issues.get(req.params.id);
  if (!issue) {
    return res.status(404).json({ error: 'Issue not found' });
  }

  const { status } = req.body ?? {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({
      error: `status must be one of: ${STATUSES.join(', ')}`,
    });
  }

  issue.status = status;
  issue.updatedAt = new Date().toISOString();
  res.json(issue);
});

// Unknown routes
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Errors, including malformed JSON bodies
app.use((err, req, res, next) => {
  const code = err.status ?? 500;
  if (code >= 500) console.error(err);
  res.status(code).json({ error: code >= 500 ? 'Internal server error' : err.message });
});

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Issue API running at http://localhost:${PORT}`);
});