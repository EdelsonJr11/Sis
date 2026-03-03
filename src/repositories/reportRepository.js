import { queryMany } from '../db/psqlClient.js';
import { sqlValue } from '../utils/sql.js';

export async function fetchOccupancyReport({ from, to }) {
  const sql = `
    SELECT
      rm.id AS room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      COUNT(r.id)::integer AS total_reservas,
      COUNT(r.id) FILTER (WHERE r.status IN ('aprovada', 'checkin', 'checkout'))::integer AS confirmadas,
      COUNT(r.id) FILTER (WHERE r.status = 'nao_compareceu')::integer AS no_show,
      COALESCE(
        ROUND(
          SUM(
            CASE
              WHEN r.id IS NULL THEN 0
              ELSE EXTRACT(EPOCH FROM (LEAST(r.end_at, ${sqlValue(to)}) - GREATEST(r.start_at, ${sqlValue(from)}))) / 3600
            END
          )::numeric,
          2
        ),
        0
      ) AS horas_reservadas
    FROM rooms rm
    LEFT JOIN reservations r
      ON r.room_id = rm.id
      AND r.start_at < ${sqlValue(to)}
      AND r.end_at > ${sqlValue(from)}
    WHERE rm.active = TRUE
    GROUP BY rm.id, rm.name, rm.code
    ORDER BY rm.name
  `;

  return queryMany(sql);
}

export async function fetchNoShowReport({ from, to }) {
  const sql = `
    SELECT
      r.id,
      r.start_at,
      r.end_at,
      u.name AS user_name,
      u.email AS user_email,
      rm.name AS room_name,
      rm.code AS room_code,
      r.purpose
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    WHERE r.status = 'nao_compareceu'
      AND r.start_at >= ${sqlValue(from)}
      AND r.end_at <= ${sqlValue(to)}
    ORDER BY r.start_at DESC
  `;

  return queryMany(sql);
}

export async function fetchDetailedReservationsReport({ from, to, status = '', roomId = '', userId = '' }) {
  const conditions = [
    `r.start_at >= ${sqlValue(from)}`,
    `r.end_at <= ${sqlValue(to)}`,
  ];

  if (status) {
    conditions.push(`r.status = ${sqlValue(status)}`);
  }

  if (roomId) {
    conditions.push(`r.room_id = ${sqlValue(Number(roomId))}`);
  }

  if (userId) {
    conditions.push(`r.user_id = ${sqlValue(Number(userId))}`);
  }

  const sql = `
    SELECT
      r.id,
      r.status,
      r.start_at,
      r.end_at,
      ROUND(EXTRACT(EPOCH FROM (r.end_at - r.start_at))::numeric / 3600, 2) AS duration_hours,
      r.purpose,
      u.id AS user_id,
      u.name AS user_name,
      u.email AS user_email,
      u.role AS user_role,
      rm.id AS room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      appr.name AS approver_name,
      r.created_at
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    LEFT JOIN users appr ON appr.id = r.approver_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY r.start_at DESC
  `;

  return queryMany(sql);
}
