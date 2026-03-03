import { httpError, sendJson } from '../utils/http.js';
import { createRoomRecord, getRoomsForPeriod, updateRoomRecord } from '../services/roomService.js';

export async function listRoomsHandler(ctx) {
  const { query, user, res } = ctx;
  const isAdmin = user?.role === 'admin';

  try {
    const rooms = await getRoomsForPeriod({
      startAt: query.startAt || null,
      endAt: query.endAt || null,
      onlyAvailable: query.onlyAvailable === 'true',
      includeInactive: isAdmin && query.includeInactive === 'true',
    });

    sendJson(res, 200, {
      ok: true,
      rooms,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function createRoomHandler(ctx) {
  const { body, user, res } = ctx;

  try {
    const room = await createRoomRecord({
      userId: user.id,
      payload: body,
    });

    sendJson(res, 201, {
      ok: true,
      message: 'Sala/laboratorio criado com sucesso.',
      room,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function updateRoomHandler(ctx) {
  const { params, body, res } = ctx;
  const roomId = Number(params.id);

  if (!Number.isFinite(roomId) || roomId <= 0) {
    throw httpError(400, 'ID da sala/laboratorio invalido.');
  }

  try {
    const room = await updateRoomRecord(roomId, body);

    sendJson(res, 200, {
      ok: true,
      message: 'Sala/laboratorio atualizado com sucesso.',
      room,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}
