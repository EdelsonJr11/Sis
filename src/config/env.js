import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');

function loadDotEnv() {
  const envPath = path.join(projectRoot, '.env');

  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator < 0) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadDotEnv();

export const env = {
  port: Number(process.env.PORT || 3000),
  sessionHours: Number(process.env.SESSION_HOURS || 8),
  cancelMinutesBefore: Number(process.env.CANCEL_MINUTES_BEFORE || 60),
  checkInEarlyMinutes: Number(process.env.CHECKIN_EARLY_MINUTES || 15),
  checkInLateMinutes: Number(process.env.CHECKIN_LATE_MINUTES || 30),
  databaseUrl: process.env.DATABASE_URL || '',
};

if (!env.databaseUrl) {
  throw new Error('A variavel DATABASE_URL nao foi definida. Configure no arquivo .env.');
}
