import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from './psqlClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..', '..');

async function main() {
  const schemaSql = fs.readFileSync(path.join(root, 'sql', 'schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(root, 'sql', 'seed.sql'), 'utf8');

  await exec(schemaSql);
  await exec(seedSql);

  process.stdout.write('Banco configurado com sucesso.\n');
}

main().catch((error) => {
  process.stderr.write(`Falha ao configurar banco: ${error.message}\n`);
  process.exit(1);
});
