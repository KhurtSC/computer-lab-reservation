// Loads .env for local development. On Render the variables are set in the dashboard.
// Imports run before the rest of a file, so any file that reads process.env
// while it loads (such as db/pool.js) must import this file first.
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile();

// Returns a variable that the program cannot run without.
export function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Add it to .env (see .env.example).`);
  return value;
}
