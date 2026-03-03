import { httpError, sendJson } from '../utils/http.js';
import {
  buildDetailedReservationsReport,
  buildNoShowReport,
  buildOccupancyReport,
  buildStatusSummary,
} from '../services/reportService.js';

export async function occupancyReportHandler(ctx) {
  const { query, res } = ctx;

  try {
    const report = await buildOccupancyReport({
      from: query.from,
      to: query.to,
    });

    sendJson(res, 200, {
      ok: true,
      report,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function noShowReportHandler(ctx) {
  const { query, res } = ctx;

  try {
    const report = await buildNoShowReport({
      from: query.from,
      to: query.to,
    });

    sendJson(res, 200, {
      ok: true,
      report,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function statusSummaryHandler(ctx) {
  const { query, res } = ctx;

  try {
    const report = await buildStatusSummary({
      from: query.from,
      to: query.to,
    });

    sendJson(res, 200, {
      ok: true,
      report,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function detailedReservationsReportHandler(ctx) {
  const { query, res } = ctx;

  try {
    const report = await buildDetailedReservationsReport({
      from: query.from,
      to: query.to,
      status: query.status,
      roomId: query.roomId,
      userId: query.userId,
    });

    sendJson(res, 200, {
      ok: true,
      report,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}
