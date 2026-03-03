import { httpError, sendJson } from '../utils/http.js';
import {
  adminDeleteReservationRequest,
  adminUpdateReservationRequest,
  cancelReservationRequest,
  checkinReservationRequest,
  checkoutReservationRequest,
  decideReservationRequest,
  getMyNotifications,
  getMyReservations,
  getPendingReservations,
  listAdminReservations,
  readNotification,
  requestReservation,
  runNoShow,
} from '../services/reservationService.js';

function parseId(value, field) {
  const id = Number(value);
  if (!Number.isFinite(id) || id <= 0) {
    throw httpError(400, `${field} invalido.`);
  }
  return id;
}

export async function createReservationHandler(ctx) {
  const { user, body, res } = ctx;

  try {
    const reservation = await requestReservation(user, body);
    sendJson(res, 201, {
      ok: true,
      message: 'Solicitacao de reserva enviada para aprovacao.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function myReservationsHandler(ctx) {
  const { user, res } = ctx;
  const reservations = await getMyReservations(user.id);

  sendJson(res, 200, {
    ok: true,
    reservations,
  });
}

export async function pendingReservationsHandler(ctx) {
  const { res } = ctx;
  const reservations = await getPendingReservations();

  sendJson(res, 200, {
    ok: true,
    reservations,
  });
}

export async function decideReservationHandler(ctx) {
  const { user, params, body, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  const approve = Boolean(body.approve);
  const reason = String(body.reason || '').trim();

  try {
    const reservation = await decideReservationRequest(user, reservationId, approve, reason);
    sendJson(res, 200, {
      ok: true,
      message: approve ? 'Reserva aprovada com sucesso.' : 'Reserva rejeitada com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function cancelReservationHandler(ctx) {
  const { user, params, body, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  try {
    const reservation = await cancelReservationRequest(user, reservationId, body.reason);
    sendJson(res, 200, {
      ok: true,
      message: 'Reserva cancelada com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function checkinHandler(ctx) {
  const { user, params, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  try {
    const reservation = await checkinReservationRequest(user, reservationId);
    sendJson(res, 200, {
      ok: true,
      message: 'Check-in registrado com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function checkoutHandler(ctx) {
  const { user, params, body, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  try {
    const reservation = await checkoutReservationRequest(user, reservationId, {
      occurrenceDescription: body.occurrenceDescription,
      severity: body.severity,
    });

    sendJson(res, 200, {
      ok: true,
      message: 'Check-out registrado com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function runNoShowHandler(ctx) {
  const { user, res } = ctx;

  try {
    const result = await runNoShow(user);
    sendJson(res, 200, {
      ok: true,
      message: `Processo no-show concluido. Reservas atualizadas: ${result.updatedCount}.`,
      result,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function listNotificationsHandler(ctx) {
  const { user, res } = ctx;
  const notifications = await getMyNotifications(user.id);

  sendJson(res, 200, {
    ok: true,
    notifications,
  });
}

export async function markNotificationReadHandler(ctx) {
  const { user, params, res } = ctx;
  const notificationId = parseId(params.id, 'Notificacao');

  try {
    const notification = await readNotification(user.id, notificationId);
    sendJson(res, 200, {
      ok: true,
      notification,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function listAdminReservationsHandler(ctx) {
  const { user, res } = ctx;

  try {
    const reservations = await listAdminReservations(user);
    sendJson(res, 200, {
      ok: true,
      reservations,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function updateAdminReservationHandler(ctx) {
  const { user, params, body, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  try {
    const reservation = await adminUpdateReservationRequest(user, reservationId, body);
    sendJson(res, 200, {
      ok: true,
      message: 'Reserva alterada com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function deleteAdminReservationHandler(ctx) {
  const { user, params, res } = ctx;
  const reservationId = parseId(params.id, 'Reserva');

  try {
    const reservation = await adminDeleteReservationRequest(user, reservationId);
    sendJson(res, 200, {
      ok: true,
      message: 'Reserva excluida com sucesso.',
      reservation,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}
