import { Router } from 'express';
import * as holidays from '../controllers/holidayController.js';
import { requireRole } from '../middleware/auth.js';

export const holidayRoutes = Router();

holidayRoutes.get('/', requireRole('student', 'staff'), holidays.list);
