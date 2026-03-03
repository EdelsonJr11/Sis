import { queryMany, queryOne } from '../db/psqlClient.js';
import { sqlIn, sqlValue } from '../utils/sql.js';

function buildAvailabilityExpression(startAt, endAt) {
  if (!startAt || !endAt) {
    return 'TRUE';
  }

  const start = sqlValue(startAt);
  const end = sqlValue(endAt);

  return `
    NOT EXISTS (
      SELECT 1
      FROM reservations rs
      WHERE rs.room_id = r.id
        AND rs.status IN ${sqlIn(['aprovada', 'checkin'])}
        AND rs.start_at < ${end}
        AND rs.end_at > ${start}
    )
    AND (
      r.maintenance_start IS NULL
      OR r.maintenance_end IS NULL
      OR NOT (r.maintenance_start < ${end} AND r.maintenance_end > ${start})
    )
  `;
}

export async function listRooms({ startAt = null, endAt = null, onlyAvailable = false, includeInactive = false } = {}) {
  const availableExpression = buildAvailabilityExpression(startAt, endAt);
  const where = [];

  if (!includeInactive) {
    where.push('r.active = TRUE');
  }

  if (onlyAvailable) {
    where.push(`(${availableExpression})`);
  }

  const sql = `
    SELECT
      r.id,
      r.name,
      r.code,
      r.room_type,
      r.location,
      r.capacity,
      r.active,
      r.maintenance_start,
      r.maintenance_end,
      (${availableExpression}) AS available
    FROM rooms r
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY r.name
  `;

  return queryMany(sql);
}

export async function findRoomById(roomId) {
  const sql = `
    SELECT id, name, code, room_type, location, capacity, active, maintenance_start, maintenance_end
    FROM rooms
    WHERE id = ${sqlValue(roomId)}
    LIMIT 1
  `;
  return queryOne(sql);
}

export async function createRoom({ name, code, roomType, location, capacity, active, maintenanceStart, maintenanceEnd, createdBy }) {
  const sql = `
    INSERT INTO rooms (
      name,
      code,
      room_type,
      location,
      capacity,
      active,
      maintenance_start,
      maintenance_end,
      created_by
    )
    VALUES (
      ${sqlValue(name)},
      ${sqlValue(code)},
      ${sqlValue(roomType)},
      ${sqlValue(location)},
      ${sqlValue(capacity)},
      ${sqlValue(active)},
      ${sqlValue(maintenanceStart)},
      ${sqlValue(maintenanceEnd)},
      ${sqlValue(createdBy)}
    )
    RETURNING id, name, code, room_type, location, capacity, active, maintenance_start, maintenance_end
  `;

  return queryOne(sql);
}

export async function updateRoom(roomId, { name, code, roomType, location, capacity, active, maintenanceStart, maintenanceEnd }) {
  const sql = `
    UPDATE rooms
    SET
      name = ${sqlValue(name)},
      code = ${sqlValue(code)},
      room_type = ${sqlValue(roomType)},
      location = ${sqlValue(location)},
      capacity = ${sqlValue(capacity)},
      active = ${sqlValue(active)},
      maintenance_start = ${sqlValue(maintenanceStart)},
      maintenance_end = ${sqlValue(maintenanceEnd)}
    WHERE id = ${sqlValue(roomId)}
    RETURNING id, name, code, room_type, location, capacity, active, maintenance_start, maintenance_end
  `;

  return queryOne(sql);
}
