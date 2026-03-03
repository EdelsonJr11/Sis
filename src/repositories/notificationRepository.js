import { exec, queryMany, queryOne } from '../db/psqlClient.js';
import { sqlValue } from '../utils/sql.js';

export async function createNotification({ userId, title, message }) {
  const sql = `
    INSERT INTO notifications (user_id, title, message)
    VALUES (${sqlValue(userId)}, ${sqlValue(title)}, ${sqlValue(message)})
    RETURNING id, user_id, title, message, read_at, created_at
  `;

  return queryOne(sql);
}

export async function listNotificationsByUser(userId) {
  const sql = `
    SELECT id, user_id, title, message, read_at, created_at
    FROM notifications
    WHERE user_id = ${sqlValue(userId)}
    ORDER BY created_at DESC
    LIMIT 100
  `;

  return queryMany(sql);
}

export async function markNotificationRead(notificationId, userId) {
  const sql = `
    UPDATE notifications
    SET read_at = NOW()
    WHERE id = ${sqlValue(notificationId)}
      AND user_id = ${sqlValue(userId)}
      AND read_at IS NULL
    RETURNING id, user_id, title, message, read_at, created_at
  `;

  return queryOne(sql);
}

export async function createBulkNotifications(userIds, title, message) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return;
  }

  const values = userIds
    .map((userId) => `(${sqlValue(userId)}, ${sqlValue(title)}, ${sqlValue(message)})`)
    .join(',\n');

  await exec(`
    INSERT INTO notifications (user_id, title, message)
    VALUES
    ${values}
  `);
}
