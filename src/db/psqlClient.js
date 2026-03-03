import { spawn } from 'node:child_process';
import { env } from '../config/env.js';

function runPsql(sql) {
  return new Promise((resolve, reject) => {
    const args = [
      env.databaseUrl,
      '-v',
      'ON_ERROR_STOP=1',
      '-qtAX',
      '-f',
      '-',
    ];

    const processRef = spawn('psql', args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PGCLIENTENCODING: 'UTF8',
      },
    });

    let stdout = '';
    let stderr = '';

    processRef.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    processRef.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    processRef.on('error', (error) => {
      reject(error);
    });

    processRef.stdin.write(sql, 'utf8');
    processRef.stdin.end();

    processRef.on('close', (code) => {
      if (code !== 0) {
        const message = stderr.trim() || `Erro ao executar psql (codigo ${code}).`;
        reject(new Error(message));
        return;
      }
      resolve(stdout.trim());
    });
  });
}

function sanitizeSql(sql) {
  return sql.trim().replace(/;\s*$/, '');
}

export async function exec(sql) {
  const safeSql = sanitizeSql(sql);
  if (!safeSql) {
    return;
  }
  await runPsql(safeSql);
}

export async function queryMany(selectSql) {
  const safeSelect = sanitizeSql(selectSql);
  const wrappedSql = `WITH data AS (${safeSelect}) SELECT COALESCE(json_agg(data), '[]'::json)::text FROM data`;
  const output = await runPsql(wrappedSql);
  if (!output) {
    return [];
  }
  return JSON.parse(output);
}

export async function queryOne(selectSql) {
  const safeSelect = sanitizeSql(selectSql);
  const wrappedSql = `WITH data AS (${safeSelect}) SELECT row_to_json(data)::text FROM data LIMIT 1`;
  const output = await runPsql(wrappedSql);

  if (!output) {
    return null;
  }

  return JSON.parse(output);
}
