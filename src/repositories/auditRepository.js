import { exec } from '../db/psqlClient.js';
import { sqlValue } from '../utils/sql.js';

export async function writeAuditLog({ userId = null, action, entity, entityId = null, details = {} }) {
  await exec(`
    INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
    VALUES (
      ${sqlValue(userId)},
      ${sqlValue(action)},
      ${sqlValue(entity)},
      ${sqlValue(entityId)},
      ${sqlValue(JSON.stringify(details))}::jsonb
    )
  `);
}
