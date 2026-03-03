import {
  fetchDetailedReservationsReport,
  fetchNoShowReport,
  fetchOccupancyReport,
} from '../repositories/reportRepository.js';
import { reservationStatusSummary } from '../repositories/reservationRepository.js';

function parseRange(from, to) {
  const defaultFrom = new Date();
  defaultFrom.setDate(defaultFrom.getDate() - 30);
  defaultFrom.setHours(0, 0, 0, 0);

  const defaultTo = new Date();
  defaultTo.setHours(23, 59, 59, 999);

  const fromDate = from ? new Date(from) : defaultFrom;
  const toDate = to ? new Date(to) : defaultTo;

  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    throw new Error('Periodo invalido para relatorio.');
  }

  if (toDate <= fromDate) {
    throw new Error('Data final precisa ser maior que data inicial.');
  }

  return {
    from: fromDate.toISOString(),
    to: toDate.toISOString(),
  };
}

export async function buildOccupancyReport({ from, to }) {
  const range = parseRange(from, to);
  const rows = await fetchOccupancyReport(range);
  const totalPeriodHours = (new Date(range.to).getTime() - new Date(range.from).getTime()) / 3600000;

  const normalized = rows.map((row) => {
    const hours = Number(row.horas_reservadas || 0);
    const occupancyRate = totalPeriodHours > 0 ? Number(((hours / totalPeriodHours) * 100).toFixed(2)) : 0;

    return {
      ...row,
      horas_reservadas: hours,
      taxa_ocupacao_percentual: occupancyRate,
    };
  });

  return {
    period: range,
    rooms: normalized,
  };
}

export async function buildNoShowReport({ from, to }) {
  const range = parseRange(from, to);
  const rows = await fetchNoShowReport(range);

  return {
    period: range,
    reservations: rows,
  };
}

export async function buildStatusSummary({ from, to }) {
  const range = parseRange(from, to);
  const rows = await reservationStatusSummary(range);

  return {
    period: range,
    summary: rows,
  };
}

export async function buildDetailedReservationsReport({ from, to, status, roomId, userId }) {
  const range = parseRange(from, to);
  const rows = await fetchDetailedReservationsReport({
    from: range.from,
    to: range.to,
    status,
    roomId,
    userId,
  });

  const uniqueUsers = new Set(rows.map((row) => row.user_id)).size;
  const uniqueRooms = new Set(rows.map((row) => row.room_id)).size;
  const totalHours = rows.reduce((sum, row) => sum + Number(row.duration_hours || 0), 0);

  return {
    period: range,
    filters: {
      status: status || null,
      roomId: roomId || null,
      userId: userId || null,
    },
    metrics: {
      total_reservas: rows.length,
      total_usuarios: uniqueUsers,
      total_salas: uniqueRooms,
      total_horas: Number(totalHours.toFixed(2)),
    },
    reservations: rows,
  };
}
