import { queryMany, queryOne } from '../db/psqlClient.js';
import { sqlIn, sqlValue } from '../utils/sql.js';

const defaultBlockingStatuses = ['aprovada', 'checkin'];

export async function findReservationById(reservationId) {
  const sql = `
    SELECT
      r.id,
      r.user_id,
      u.name AS user_name,
      u.email AS user_email,
      u.role AS user_role,
      r.room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      r.start_at,
      r.end_at,
      r.purpose,
      r.status,
      r.approval_required,
      r.approver_id,
      appr.name AS approver_name,
      r.decision_reason,
      r.canceled_reason,
      r.checkin_at,
      r.checkout_at,
      r.created_at,
      r.updated_at
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    LEFT JOIN users appr ON appr.id = r.approver_id
    WHERE r.id = ${sqlValue(reservationId)}
    LIMIT 1
  `;

  return queryOne(sql);
}

export async function hasConflict({
  roomId,
  startAt,
  endAt,
  ignoreReservationId = null,
  blockingStatuses = defaultBlockingStatuses,
}) {
  const ignoreSql = ignoreReservationId ? `AND r.id <> ${sqlValue(ignoreReservationId)}` : '';

  const sql = `
    SELECT
      r.id,
      r.start_at,
      r.end_at,
      r.status,
      u.name AS requested_by
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    WHERE r.room_id = ${sqlValue(roomId)}
      AND r.status IN ${sqlIn(blockingStatuses)}
      AND r.start_at < ${sqlValue(endAt)}
      AND r.end_at > ${sqlValue(startAt)}
      ${ignoreSql}
    ORDER BY r.start_at
    LIMIT 1
  `;

  return queryOne(sql);
}

export async function createReservation({ userId, roomId, startAt, endAt, purpose, approvalRequired = true }) {
  const sql = `
    INSERT INTO reservations (
      user_id,
      room_id,
      start_at,
      end_at,
      purpose,
      status,
      approval_required
    )
    VALUES (
      ${sqlValue(userId)},
      ${sqlValue(roomId)},
      ${sqlValue(startAt)},
      ${sqlValue(endAt)},
      ${sqlValue(purpose)},
      'pendente',
      ${sqlValue(approvalRequired)}
    )
    RETURNING id
  `;

  const inserted = await queryOne(sql);
  return findReservationById(inserted.id);
}

export async function listReservationsByUser(userId) {
  const sql = `
    SELECT
      r.id,
      r.user_id,
      u.name AS user_name,
      r.room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      r.start_at,
      r.end_at,
      r.purpose,
      r.status,
      r.approval_required,
      r.approver_id,
      appr.name AS approver_name,
      r.decision_reason,
      r.canceled_reason,
      r.checkin_at,
      r.checkout_at,
      r.created_at,
      r.updated_at
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    LEFT JOIN users appr ON appr.id = r.approver_id
    WHERE r.user_id = ${sqlValue(userId)}
    ORDER BY r.start_at DESC
  `;

  return queryMany(sql);
}

export async function listAllReservations() {
  const sql = `
    SELECT
      r.id,
      r.user_id,
      u.name AS user_name,
      u.email AS user_email,
      u.role AS user_role,
      r.room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      r.start_at,
      r.end_at,
      r.purpose,
      r.status,
      r.approval_required,
      r.approver_id,
      appr.name AS approver_name,
      r.decision_reason,
      r.canceled_reason,
      r.checkin_at,
      r.checkout_at,
      r.created_at,
      r.updated_at
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    LEFT JOIN users appr ON appr.id = r.approver_id
    ORDER BY r.start_at DESC, r.id DESC
  `;

  return queryMany(sql);
}

export async function listPendingReservations() {
  const sql = `
    SELECT
      r.id,
      r.user_id,
      u.name AS user_name,
      u.email AS user_email,
      r.room_id,
      rm.name AS room_name,
      rm.code AS room_code,
      r.start_at,
      r.end_at,
      r.purpose,
      r.status,
      r.created_at
    FROM reservations r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN rooms rm ON rm.id = r.room_id
    WHERE r.status = 'pendente'
    ORDER BY r.created_at ASC
  `;

  return queryMany(sql);
}

export async function decideReservation({ reservationId, approverId, approve, reason }) {
  const newStatus = approve ? 'aprovada' : 'rejeitada';

  const sql = `
    UPDATE reservations
    SET
      status = ${sqlValue(newStatus)},
      approver_id = ${sqlValue(approverId)},
      decision_reason = ${sqlValue(reason || null)},
      updated_at = NOW()
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  const row = await queryOne(sql);
  return row ? findReservationById(row.id) : null;
}

export async function cancelReservation({ reservationId, reason }) {
  const sql = `
    UPDATE reservations
    SET
      status = 'cancelada',
      canceled_reason = ${sqlValue(reason || null)},
      updated_at = NOW()
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  const row = await queryOne(sql);
  return row ? findReservationById(row.id) : null;
}

export async function checkinReservation(reservationId) {
  const sql = `
    UPDATE reservations
    SET
      status = 'checkin',
      checkin_at = NOW(),
      updated_at = NOW()
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  const row = await queryOne(sql);
  return row ? findReservationById(row.id) : null;
}

export async function checkoutReservation(reservationId) {
  const sql = `
    UPDATE reservations
    SET
      status = 'checkout',
      checkout_at = NOW(),
      updated_at = NOW()
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  const row = await queryOne(sql);
  return row ? findReservationById(row.id) : null;
}

export async function markNoShowReservations(referenceTime) {
  const sql = `
    UPDATE reservations
    SET
      status = 'nao_compareceu',
      updated_at = NOW()
    WHERE status = 'aprovada'
      AND checkin_at IS NULL
      AND start_at < ${sqlValue(referenceTime)}
    RETURNING id
  `;

  return queryMany(sql);
}

export async function createOccurrence({ reservationId, reportedBy, description, severity }) {
  const sql = `
    INSERT INTO occurrences (reservation_id, reported_by, description, severity)
    VALUES (
      ${sqlValue(reservationId)},
      ${sqlValue(reportedBy)},
      ${sqlValue(description)},
      ${sqlValue(severity || 'media')}
    )
    RETURNING id, reservation_id, reported_by, description, severity, created_at
  `;

  return queryOne(sql);
}

export async function adminUpdateReservation(
  reservationId,
  {
    roomId,
    startAt,
    endAt,
    purpose,
    status,
    approvalRequired,
    approverId,
    decisionReason,
    canceledReason,
    checkinAt,
    checkoutAt,
  }
) {
  const sql = `
    UPDATE reservations
    SET
      room_id = ${sqlValue(roomId)},
      start_at = ${sqlValue(startAt)},
      end_at = ${sqlValue(endAt)},
      purpose = ${sqlValue(purpose)},
      status = ${sqlValue(status)},
      approval_required = ${sqlValue(approvalRequired)},
      approver_id = ${sqlValue(approverId)},
      decision_reason = ${sqlValue(decisionReason)},
      canceled_reason = ${sqlValue(canceledReason)},
      checkin_at = ${sqlValue(checkinAt)},
      checkout_at = ${sqlValue(checkoutAt)},
      updated_at = NOW()
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  const row = await queryOne(sql);
  return row ? findReservationById(row.id) : null;
}

export async function adminDeleteReservation(reservationId) {
  const sql = `
    DELETE FROM reservations
    WHERE id = ${sqlValue(reservationId)}
    RETURNING id
  `;

  return queryOne(sql);
}

export async function reservationStatusSummary({ from, to }) {
  const sql = `
    SELECT
      status,
      COUNT(*)::integer AS total
    FROM reservations
    WHERE start_at >= ${sqlValue(from)}
      AND end_at <= ${sqlValue(to)}
    GROUP BY status
    ORDER BY status
  `;

  return queryMany(sql);
}

