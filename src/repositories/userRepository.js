import { exec, queryMany, queryOne } from '../db/psqlClient.js';
import { sqlIn, sqlValue } from '../utils/sql.js';

export async function createUser({ name, email, passwordHash, role }) {
  const sql = `
    INSERT INTO users (name, email, password_hash, role, active)
    VALUES (${sqlValue(name)}, ${sqlValue(email)}, ${sqlValue(passwordHash)}, ${sqlValue(role)}, TRUE)
    RETURNING id, name, email, role, active, created_at
  `;

  return queryOne(sql);
}

export async function findUserByEmail(email) {
  const sql = `
    SELECT id, name, email, password_hash, role, active, created_at
    FROM users
    WHERE email = ${sqlValue(email)}
    LIMIT 1
  `;

  return queryOne(sql);
}

export async function findUserById(id) {
  const sql = `
    SELECT id, name, email, role, active, created_at
    FROM users
    WHERE id = ${sqlValue(id)}
    LIMIT 1
  `;

  return queryOne(sql);
}

export async function listApprovers() {
  const sql = `
    SELECT id, name, email, role
    FROM users
    WHERE active = TRUE
      AND role IN ${sqlIn(['admin', 'coordenador'])}
    ORDER BY name
  `;

  return queryMany(sql);
}

export async function listUsers() {
  const sql = `
    SELECT id, name, email, role, active, created_at
    FROM users
    ORDER BY created_at DESC
  `;
  return queryMany(sql);
}

export async function setUserActive(id, active) {
  const sql = `
    UPDATE users
    SET active = ${sqlValue(active)}
    WHERE id = ${sqlValue(id)}
    RETURNING id, name, email, role, active, created_at
  `;

  return queryOne(sql);
}

export async function setUserRole(id, role) {
  const sql = `
    UPDATE users
    SET role = ${sqlValue(role)}
    WHERE id = ${sqlValue(id)}
    RETURNING id, name, email, role, active, created_at
  `;

  return queryOne(sql);
}

export async function deleteUserProfile(userId) {
  const existing = await queryOne(`
    SELECT id, name, email, role, active, created_at
    FROM users
    WHERE id = ${sqlValue(userId)}
    LIMIT 1
  `);

  if (!existing) {
    return null;
  }

  await exec(`
    BEGIN;
      UPDATE reservations
      SET approver_id = NULL
      WHERE approver_id = ${sqlValue(userId)};

      UPDATE rooms
      SET created_by = NULL
      WHERE created_by = ${sqlValue(userId)};

      UPDATE occurrences
      SET reported_by = NULL
      WHERE reported_by = ${sqlValue(userId)};

      UPDATE audit_logs
      SET user_id = NULL
      WHERE user_id = ${sqlValue(userId)};

      DELETE FROM reservations
      WHERE user_id = ${sqlValue(userId)};

      DELETE FROM users
      WHERE id = ${sqlValue(userId)};
    COMMIT;
  `);

  return existing;
}
