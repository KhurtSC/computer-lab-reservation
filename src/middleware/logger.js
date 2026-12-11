import { appendFile, mkdirSync } from 'node:fs';
import path from 'node:path';

// '2026-12-11T06:30:05.000Z GET /api/issues 200 12ms'
// Query strings, bodies and cookies are left out because they can hold private data.
export function formatLine({ method, url, status, ms }, now = new Date()) {
  return `${now.toISOString()} ${method} ${url.split('?')[0]} ${status} ${ms}ms\n`;
}

// Returns middleware that adds one line to the log file for every request.
export function createLogger(file = path.join('logs', 'requests.log')) {
  mkdirSync(path.dirname(file), { recursive: true });

  return (req, res, next) => {
    const start = Date.now();
    // 'finish' fires after the response is sent, when the status is known.
    res.on('finish', () => {
      const line = formatLine({
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        ms: Date.now() - start,
      });
      appendFile(file, line, (error) => {
        if (error) console.error('Could not write the log:', error.message);
      });
    });
    next();
  };
}
