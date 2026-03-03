import { createRoom, findRoomById, listRooms, updateRoom } from '../repositories/roomRepository.js';

function normalizeRoomType(roomType) {
  const value = String(roomType || '').toLowerCase();
  if (value === 'sala' || value === 'laboratorio') {
    return value;
  }
  throw new Error('Tipo de sala invalido. Use sala ou laboratorio.');
}

function normalizeDateOrNull(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Data de manutencao invalida.');
  }
  return date.toISOString();
}

export async function getRoomsForPeriod({ startAt, endAt, onlyAvailable = false, includeInactive = false }) {
  return listRooms({
    startAt: startAt ? new Date(startAt).toISOString() : null,
    endAt: endAt ? new Date(endAt).toISOString() : null,
    onlyAvailable,
    includeInactive,
  });
}

export async function createRoomRecord({ userId, payload }) {
  const name = String(payload.name || '').trim();
  const code = String(payload.code || '').trim().toUpperCase();
  const roomType = normalizeRoomType(payload.roomType);
  const location = String(payload.location || '').trim();
  const capacity = Number(payload.capacity || 0);
  const active = payload.active !== false;
  const maintenanceStart = normalizeDateOrNull(payload.maintenanceStart);
  const maintenanceEnd = normalizeDateOrNull(payload.maintenanceEnd);

  if (name.length < 3) {
    throw new Error('Nome da sala/laboratorio invalido.');
  }

  if (code.length < 3) {
    throw new Error('Codigo da sala/laboratorio invalido.');
  }

  if (!location) {
    throw new Error('Localizacao obrigatoria.');
  }

  if (!Number.isFinite(capacity) || capacity < 0) {
    throw new Error('Capacidade invalida.');
  }

  if (maintenanceStart && maintenanceEnd && new Date(maintenanceEnd) <= new Date(maintenanceStart)) {
    throw new Error('Fim da manutencao deve ser maior que o inicio.');
  }

  return createRoom({
    name,
    code,
    roomType,
    location,
    capacity,
    active,
    maintenanceStart,
    maintenanceEnd,
    createdBy: userId,
  });
}

export async function updateRoomRecord(roomId, payload) {
  const current = await findRoomById(roomId);
  if (!current) {
    throw new Error('Sala/laboratorio nao encontrado.');
  }

  const name = String(payload.name ?? current.name).trim();
  const code = String(payload.code ?? current.code).trim().toUpperCase();
  const roomType = normalizeRoomType(payload.roomType ?? current.room_type);
  const location = String(payload.location ?? current.location).trim();
  const capacity = Number(payload.capacity ?? current.capacity);
  const active = payload.active ?? current.active;
  const maintenanceStart = normalizeDateOrNull(payload.maintenanceStart ?? current.maintenance_start);
  const maintenanceEnd = normalizeDateOrNull(payload.maintenanceEnd ?? current.maintenance_end);

  if (maintenanceStart && maintenanceEnd && new Date(maintenanceEnd) <= new Date(maintenanceStart)) {
    throw new Error('Fim da manutencao deve ser maior que o inicio.');
  }

  return updateRoom(roomId, {
    name,
    code,
    roomType,
    location,
    capacity,
    active,
    maintenanceStart,
    maintenanceEnd,
  });
}
