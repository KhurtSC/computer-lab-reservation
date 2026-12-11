// The app's settings. They come from .env on your own computer, if there is one.
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile();

export const PORT = process.env.PORT || 3000;
export const DATABASE_FILE = process.env.DATABASE_FILE || 'data/lab.db';
