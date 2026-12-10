import { existsSync } from 'node:fs';
import { app } from './app.js';

if (existsSync('.env')) process.loadEnvFile();

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});