import { Router } from 'express';
import * as computers from '../controllers/computerController.js';
import { requireRole } from '../middleware/auth.js';

export const computerRoutes = Router();

computerRoutes.get('/', requireRole('student', 'staff'), computers.list);
