// Writes one line per request or error to a file, using fs and path.
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

let logFile = null; // until this is set, nothing is written, so tests leave no files

export async function setLogFile(file) {
  await mkdir(path.dirname(file), { recursive: true });
  logFile = file;
}

export async function log(message) {
  if (!logFile) return;
  try {
    await appendFile(logFile, `${new Date().toISOString()} ${message}\n`);
  } catch (error) {
    // A full disk must not stop the app.
    console.error('Could not write to the log file:', error.message);
  }
}
