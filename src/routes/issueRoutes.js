import { Router } from 'express';
import * as issues from '../controllers/issueController.js';
import { requireRole } from '../middleware/auth.js';

export const issueRoutes = Router();

const anyUser = requireRole('student', 'staff');
const student = requireRole('student');
const staff = requireRole('staff');

issueRoutes.get('/summary', staff, issues.summary); // must be before /:id
issueRoutes.get('/', anyUser, issues.list);
issueRoutes.get('/:id', anyUser, issues.show);
issueRoutes.post('/', student, issues.create);
issueRoutes.put('/:id', staff, issues.update);
issueRoutes.delete('/:id', staff, issues.remove);