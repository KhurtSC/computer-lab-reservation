import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireRole } from '../middleware/auth.js';

export const authRoutes = Router();

authRoutes.post('/register', auth.register);
authRoutes.post('/login', auth.login);
authRoutes.post('/logout', auth.logout);
authRoutes.get('/me', requireRole('student', 'staff'), auth.me);
