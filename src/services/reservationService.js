import { env } from '../config/env.js';
import { findRoomById } from '../repositories/roomRepository.js';
import {
  adminDeleteReservation,
  adminUpdateReservation,
  cancelReservation,
  checkinReservation,
  checkoutReservation,
  createOccurrence,
  createReservation,
  decideReservation,
  findReservationById,
  hasConflict,
  listAllReservations,
  listPendingReservations,
  listReservationsByUser,
  markNoShowReservations,
} from '../repositories/reservationRepository.js';
import {
  createBulkNotifications,
  createNotification,
  listNotificationsByUser,
  markNotificationRead,
} from '../repositories/notificationRepository.js';
import { listApprovers } from '../repositories/userRepository.js';
import { writeAuditLog } from '../repositories/auditRepository.js';
import { minutesBetween, parseDateInput } from '../utils/date.js';

const validOccurrenceSeverity = new Set(['baixa', 'media', 'alta']);
const validReservationStatuses = new Set([
  'pendente',
  'aprovada',
  'rejeitada',
  'cancelada',
  'checkin',
  'checkout',
  'nao_compareceu',
]);
const blockingStatuses = new Set(['aprovada', 'checkin']);

function isApproverRole(role) {
  return role === 'admin' || role === 'coordenador';
}

function ensureAdminRole(role) {
  if (role !== 'admin') {
    throw new Error('Apenas administrador pode executar esta acao.');
  }
}

function assertFutureDate(startDate) {
  const now = new Date();
  if (startDate <= now) {
    throw new Error('A reserva deve iniciar em data futura.');
  }
}

function validateReservationInterval(startDate, endDate) {
  if (endDate <= startDate) {
    throw new Error('Data final deve ser maior que data inicial.');
  }
}

function normalizeStatus(value, fallbackStatus) {
  const normalized = String(value || fallbackStatus || '').trim().toLowerCase();
  if (!validReservationStatuses.has(normalized)) {
    throw new Error('Status de reserva invalido.');
  }
  return normalized;
}

function statusFieldsForAdminUpdate(existing, status, adminUserId, startAtIso, endAtIso) {
  const fields = {
    approvalRequired: existing.approval_required,
    approverId: existing.approver_id,
    decisionReason: existing.decision_reason,
    canceledReason: existing.canceled_reason,
    checkinAt: existing.checkin_at,
    checkoutAt: existing.checkout_at,
  };

  if (status === 'pendente') {
    return {
      approvalRequired: true,
      approverId: null,
      decisionReason: null,
      canceledReason: null,
      checkinAt: null,
      checkoutAt: null,
    };
  }

  if (status === 'aprovada') {
    return {
      ...fields,
      approvalRequired: true,
      approverId: fields.approverId || adminUserId,
      decisionReason: null,
      canceledReason: null,
      checkinAt: null,
      checkoutAt: null,
    };
  }

  if (status === 'rejeitada') {
    return {
      ...fields,
      approvalRequired: true,
      approverId: adminUserId,
      decisionReason: fields.decisionReason || 'Rejeitada pelo administrador.',
      canceledReason: null,
      checkinAt: null,
      checkoutAt: null,
    };
  }

  if (status === 'cancelada') {
    return {
      ...fields,
      canceledReason: fields.canceledReason || 'Cancelada pelo administrador.',
      checkinAt: null,
      checkoutAt: null,
    };
  }

  if (status === 'checkin') {
    return {
      ...fields,
      approverId: fields.approverId || adminUserId,
      canceledReason: null,
      checkinAt: fields.checkinAt || new Date().toISOString(),
      checkoutAt: null,
    };
  }

  if (status === 'checkout') {
    return {
      ...fields,
      approverId: fields.approverId || adminUserId,
      canceledReason: null,
      checkinAt: fields.checkinAt || startAtIso,
      checkoutAt: fields.checkoutAt || endAtIso,
    };
  }

  if (status === 'nao_compareceu') {
    return {
      ...fields,
      approverId: fields.approverId || adminUserId,
      checkinAt: null,
      checkoutAt: null,
    };
  }

  return fields;
}

function ensureMaintenanceFree(room, startDate, endDate) {
  if (!room.maintenance_start || !room.maintenance_end) {
    return;
  }

  const maintenanceStart = new Date(room.maintenance_start);
  const maintenanceEnd = new Date(room.maintenance_end);

  const overlap = maintenanceStart < endDate && maintenanceEnd > startDate;
  if (overlap) {
    throw new Error('Sala/laboratorio indisponivel por manutencao no periodo informado.');
  }
}

async function notifyApprovers(title, message) {
  const approvers = await listApprovers();
  const ids = approvers.map((user) => user.id);
  await createBulkNotifications(ids, title, message);
}

export async function requestReservation(user, payload) {
  const roomId = Number(payload.roomId);
  const purpose = String(payload.purpose || '').trim();
  const startDate = parseDateInput(payload.startAt, 'inicio');
  const endDate = parseDateInput(payload.endAt, 'fim');

  if (!Number.isFinite(roomId) || roomId <= 0) {
    throw new Error('Sala/laboratorio invalido.');
  }

  if (purpose.length < 5) {
    throw new Error('Descreva a finalidade da reserva (minimo 5 caracteres).');
  }

  assertFutureDate(startDate);
  validateReservationInterval(startDate, endDate);

  const room = await findRoomById(roomId);
  if (!room || !room.active) {
    throw new Error('Sala/laboratorio nao encontrado ou inativo.');
  }

  ensureMaintenanceFree(room, startDate, endDate);

  const conflict = await hasConflict({
    roomId,
    startAt: startDate.toISOString(),
    endAt: endDate.toISOString(),
  });

  if (conflict) {
    throw new Error(`Conflito detectado com reserva existente (${conflict.start_at} ate ${conflict.end_at}).`);
  }

  const reservation = await createReservation({
    userId: user.id,
    roomId,
    startAt: startDate.toISOString(),
    endAt: endDate.toISOString(),
    purpose,
    approvalRequired: true,
  });

  await notifyApprovers(
    'Nova solicitacao de reserva',
    `${user.name} solicitou ${room.name} de ${reservation.start_at} ate ${reservation.end_at}.`
  );

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_requested',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      roomId,
      startAt: reservation.start_at,
      endAt: reservation.end_at,
      purpose,
    },
  });

  return reservation;
}

export async function getMyReservations(userId) {
  return listReservationsByUser(userId);
}

export async function getPendingReservations() {
  return listPendingReservations();
}

export async function decideReservationRequest(user, reservationId, approve, reason) {
  if (!isApproverRole(user.role)) {
    throw new Error('Apenas admin/coordenador pode aprovar ou rejeitar reservas.');
  }

  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  if (reservation.status !== 'pendente') {
    throw new Error('Apenas reservas pendentes podem ser analisadas.');
  }

  if (!approve && String(reason || '').trim().length < 5) {
    throw new Error('Informe um motivo para rejeicao (minimo 5 caracteres).');
  }

  if (approve) {
    const conflict = await hasConflict({
      roomId: reservation.room_id,
      startAt: reservation.start_at,
      endAt: reservation.end_at,
      ignoreReservationId: reservation.id,
    });

    if (conflict) {
      throw new Error('Conflito detectado no momento da aprovacao. Tente outro horario.');
    }
  }

  const updated = await decideReservation({
    reservationId,
    approverId: user.id,
    approve,
    reason: reason || null,
  });

  await createNotification({
    userId: reservation.user_id,
    title: approve ? 'Reserva aprovada' : 'Reserva rejeitada',
    message: approve
      ? `Sua reserva da sala ${reservation.room_name} foi aprovada.`
      : `Sua reserva da sala ${reservation.room_name} foi rejeitada. Motivo: ${reason}`,
  });

  await writeAuditLog({
    userId: user.id,
    action: approve ? 'reservation_approved' : 'reservation_rejected',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      reason: reason || null,
    },
  });

  return updated;
}

export async function cancelReservationRequest(user, reservationId, reason) {
  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  const canModerate = isApproverRole(user.role);
  const isOwner = reservation.user_id === user.id;

  if (!canModerate && !isOwner) {
    throw new Error('Voce nao tem permissao para cancelar esta reserva.');
  }

  if (!['pendente', 'aprovada'].includes(reservation.status)) {
    throw new Error('Apenas reservas pendentes ou aprovadas podem ser canceladas.');
  }

  const now = new Date();
  const startAt = new Date(reservation.start_at);

  if (!canModerate) {
    const deltaMinutes = minutesBetween(now, startAt);
    if (deltaMinutes < env.cancelMinutesBefore) {
      throw new Error(`Cancelamento permitido ate ${env.cancelMinutesBefore} minutos antes do inicio.`);
    }
  }

  const updated = await cancelReservation({
    reservationId,
    reason: String(reason || '').trim() || null,
  });

  const notifyUserId = reservation.user_id;
  const actor = canModerate ? `${user.name} (aprovador)` : user.name;

  await createNotification({
    userId: notifyUserId,
    title: 'Reserva cancelada',
    message: `A reserva da sala ${reservation.room_name} foi cancelada por ${actor}.`,
  });

  await notifyApprovers(
    'Reserva cancelada',
    `Reserva #${reservation.id} da sala ${reservation.room_name} foi cancelada.`
  );

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_canceled',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      reason: reason || null,
    },
  });

  return updated;
}

export async function checkinReservationRequest(user, reservationId) {
  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  const canModerate = isApproverRole(user.role);
  const isOwner = reservation.user_id === user.id;

  if (!canModerate && !isOwner) {
    throw new Error('Voce nao pode registrar check-in desta reserva.');
  }

  if (reservation.status !== 'aprovada') {
    throw new Error('Check-in so pode ser feito em reservas aprovadas.');
  }

  const now = new Date();
  const startAt = new Date(reservation.start_at);
  const earlyWindow = new Date(startAt.getTime() - env.checkInEarlyMinutes * 60000);
  const lateWindow = new Date(startAt.getTime() + env.checkInLateMinutes * 60000);

  if (now < earlyWindow || now > lateWindow) {
    throw new Error(
      `Check-in permitido de ${env.checkInEarlyMinutes} min antes ate ${env.checkInLateMinutes} min depois do inicio.`
    );
  }

  const updated = await checkinReservation(reservationId);

  await createNotification({
    userId: reservation.user_id,
    title: 'Check-in registrado',
    message: `Check-in da reserva da sala ${reservation.room_name} registrado com sucesso.`,
  });

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_checkin',
    entity: 'reservation',
    entityId: reservation.id,
    details: {},
  });

  return updated;
}

export async function checkoutReservationRequest(user, reservationId, { occurrenceDescription, severity }) {
  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  const canModerate = isApproverRole(user.role);
  const isOwner = reservation.user_id === user.id;

  if (!canModerate && !isOwner) {
    throw new Error('Voce nao pode registrar check-out desta reserva.');
  }

  if (reservation.status !== 'checkin') {
    throw new Error('Check-out so pode ser feito apos check-in.');
  }

  const updated = await checkoutReservation(reservationId);

  if (occurrenceDescription && String(occurrenceDescription).trim().length >= 5) {
    const normalizedSeverity = validOccurrenceSeverity.has(String(severity || '').toLowerCase())
      ? String(severity).toLowerCase()
      : 'media';

    await createOccurrence({
      reservationId,
      reportedBy: user.id,
      description: String(occurrenceDescription).trim(),
      severity: normalizedSeverity,
    });
  }

  await createNotification({
    userId: reservation.user_id,
    title: 'Check-out registrado',
    message: `Check-out da reserva da sala ${reservation.room_name} registrado com sucesso.`,
  });

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_checkout',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      hasOccurrence: Boolean(occurrenceDescription),
    },
  });

  return updated;
}

export async function runNoShow(user) {
  if (!isApproverRole(user.role)) {
    throw new Error('Apenas admin/coordenador pode executar no-show.');
  }

  const reference = new Date(Date.now() - env.checkInLateMinutes * 60000);
  const changed = await markNoShowReservations(reference.toISOString());

  for (const row of changed) {
    const reservation = await findReservationById(row.id);
    if (!reservation) {
      continue;
    }

    await createNotification({
      userId: reservation.user_id,
      title: 'Reserva marcada como no-show',
      message: `Sua reserva da sala ${reservation.room_name} foi marcada como nao compareceu (sem check-in).`,
    });
  }

  await writeAuditLog({
    userId: user.id,
    action: 'run_no_show',
    entity: 'reservation',
    entityId: null,
    details: {
      totalUpdated: changed.length,
      reference,
    },
  });

  return { updatedCount: changed.length };
}

export async function listAdminReservations(user) {
  ensureAdminRole(user.role);
  return listAllReservations();
}

export async function adminUpdateReservationRequest(user, reservationId, payload) {
  ensureAdminRole(user.role);

  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  const roomId = Number(payload.roomId ?? reservation.room_id);
  if (!Number.isFinite(roomId) || roomId <= 0) {
    throw new Error('Sala/laboratorio invalido.');
  }

  const purpose = String(payload.purpose ?? reservation.purpose ?? '').trim();
  if (purpose.length < 5) {
    throw new Error('Descreva a finalidade da reserva (minimo 5 caracteres).');
  }

  const startDate = parseDateInput(payload.startAt ?? reservation.start_at, 'inicio');
  const endDate = parseDateInput(payload.endAt ?? reservation.end_at, 'fim');
  validateReservationInterval(startDate, endDate);

  const room = await findRoomById(roomId);
  if (!room) {
    throw new Error('Sala/laboratorio nao encontrado.');
  }

  ensureMaintenanceFree(room, startDate, endDate);

  const status = normalizeStatus(payload.status, reservation.status);
  const startAtIso = startDate.toISOString();
  const endAtIso = endDate.toISOString();

  if (blockingStatuses.has(status)) {
    const conflict = await hasConflict({
      roomId,
      startAt: startAtIso,
      endAt: endAtIso,
      ignoreReservationId: reservation.id,
    });

    if (conflict) {
      throw new Error(
        `Conflito detectado com reserva existente (${conflict.start_at} ate ${conflict.end_at}).`
      );
    }
  }

  const statusFields = statusFieldsForAdminUpdate(reservation, status, user.id, startAtIso, endAtIso);

  const updated = await adminUpdateReservation(reservationId, {
    roomId,
    startAt: startAtIso,
    endAt: endAtIso,
    purpose,
    status,
    approvalRequired: statusFields.approvalRequired,
    approverId: statusFields.approverId,
    decisionReason: statusFields.decisionReason,
    canceledReason: statusFields.canceledReason,
    checkinAt: statusFields.checkinAt,
    checkoutAt: statusFields.checkoutAt,
  });

  if (!updated) {
    throw new Error('Nao foi possivel atualizar a reserva.');
  }

  await createNotification({
    userId: reservation.user_id,
    title: 'Reserva alterada pelo administrador',
    message: `Sua reserva #${reservation.id} foi atualizada no sistema.`,
  });

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_admin_updated',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      before: {
        roomId: reservation.room_id,
        startAt: reservation.start_at,
        endAt: reservation.end_at,
        status: reservation.status,
      },
      after: {
        roomId: updated.room_id,
        startAt: updated.start_at,
        endAt: updated.end_at,
        status: updated.status,
      },
    },
  });

  return updated;
}

export async function adminDeleteReservationRequest(user, reservationId) {
  ensureAdminRole(user.role);

  const reservation = await findReservationById(reservationId);
  if (!reservation) {
    throw new Error('Reserva nao encontrada.');
  }

  const deleted = await adminDeleteReservation(reservationId);
  if (!deleted) {
    throw new Error('Nao foi possivel excluir a reserva.');
  }

  await createNotification({
    userId: reservation.user_id,
    title: 'Reserva excluida pelo administrador',
    message: `Sua reserva #${reservation.id} foi excluida do sistema.`,
  });

  await writeAuditLog({
    userId: user.id,
    action: 'reservation_admin_deleted',
    entity: 'reservation',
    entityId: reservation.id,
    details: {
      roomId: reservation.room_id,
      startAt: reservation.start_at,
      endAt: reservation.end_at,
      status: reservation.status,
    },
  });

  return reservation;
}

export async function getMyNotifications(userId) {
  return listNotificationsByUser(userId);
}

export async function readNotification(userId, notificationId) {
  const updated = await markNotificationRead(notificationId, userId);
  if (!updated) {
    throw new Error('Notificacao nao encontrada.');
  }
  return updated;
}
