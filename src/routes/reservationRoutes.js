import { Router } from 'express';
import * as reservations from '../controllers/reservationController.js';
import { requireRole } from '../middleware/auth.js';

export const reservationRoutes = Router();

const anyUser = requireRole('student', 'staff');
const student = requireRole('student');

reservationRoutes.get('/', anyUser, reservations.list);
reservationRoutes.get('/busy', anyUser, reservations.busy); // must be before /:id
reservationRoutes.get('/:id', anyUser, reservations.show);
reservationRoutes.post('/', student, reservations.create);
reservationRoutes.put('/:id', student, reservations.update);
reservationRoutes.delete('/:id', anyUser, reservations.remove);
