import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SESSION_COOKIE_NAME, ADMIN_ROLES, APPROVER_ROLES } from './config/constants.js';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
} from './controllers/authController.js';
import {
  createUserByAdminHandler,
  deleteUserProfileHandler,
  listUsersHandler,
  updateUserRoleHandler,
  updateUserStatusHandler,
} from './controllers/adminController.js';
import {
  detailedReservationsReportHandler,
  noShowReportHandler,
  occupancyReportHandler,
  statusSummaryHandler,
} from './controllers/reportController.js';
import {
  createRoomHandler,
  listRoomsHandler,
  updateRoomHandler,
} from './controllers/roomController.js';
import {
  cancelReservationHandler,
  checkinHandler,
  checkoutHandler,
  createReservationHandler,
  deleteAdminReservationHandler,
  listAdminReservationsHandler,
  listNotificationsHandler,
  markNotificationReadHandler,
  myReservationsHandler,
  pendingReservationsHandler,
  decideReservationHandler,
  runNoShowHandler,
  updateAdminReservationHandler,
} from './controllers/reservationController.js';
import { createRouter } from './routes/router.js';
import { requireAuth, requireRole } from './routes/authGuard.js';
import { getSession, touchSession } from './services/sessionService.js';
import { httpError, parseCookies, parseJsonBody, sendJson } from './utils/http.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const publicDir = path.join(projectRoot, 'public');

const contentTypeByExtension = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const router = createRouter();

function withAuth(handler) {
  return async (ctx) => {
    requireAuth(ctx);
    await handler(ctx);
  };
}

function withRole(roles, handler) {
  return async (ctx) => {
    requireRole(ctx, roles);
    await handler(ctx);
  };
}

router.register('POST', '/api/auth/register', registerHandler);
router.register('POST', '/api/auth/login', loginHandler);
router.register('POST', '/api/auth/logout', logoutHandler);
router.register('GET', '/api/auth/me', meHandler);

router.register('GET', '/api/rooms', withAuth(listRoomsHandler));
router.register('POST', '/api/rooms', withRole(ADMIN_ROLES, createRoomHandler));
router.register('PUT', '/api/rooms/:id', withRole(ADMIN_ROLES, updateRoomHandler));

router.register('POST', '/api/reservations', withAuth(createReservationHandler));
router.register('GET', '/api/reservations/mine', withAuth(myReservationsHandler));
router.register('GET', '/api/reservations/pending', withRole(APPROVER_ROLES, pendingReservationsHandler));
router.register('POST', '/api/reservations/:id/decision', withRole(APPROVER_ROLES, decideReservationHandler));
router.register('POST', '/api/reservations/:id/cancel', withAuth(cancelReservationHandler));
router.register('POST', '/api/reservations/:id/checkin', withAuth(checkinHandler));
router.register('POST', '/api/reservations/:id/checkout', withAuth(checkoutHandler));
router.register('POST', '/api/system/no-show', withRole(APPROVER_ROLES, runNoShowHandler));

router.register('GET', '/api/notifications/mine', withAuth(listNotificationsHandler));
router.register('POST', '/api/notifications/:id/read', withAuth(markNotificationReadHandler));

router.register('GET', '/api/reports/occupancy', withRole(APPROVER_ROLES, occupancyReportHandler));
router.register('GET', '/api/reports/no-show', withRole(APPROVER_ROLES, noShowReportHandler));
router.register('GET', '/api/reports/status-summary', withRole(APPROVER_ROLES, statusSummaryHandler));
router.register('GET', '/api/reports/reservations-detailed', withRole(APPROVER_ROLES, detailedReservationsReportHandler));
router.register('GET', '/api/admin/users', withRole(ADMIN_ROLES, listUsersHandler));
router.register('POST', '/api/admin/users', withRole(ADMIN_ROLES, createUserByAdminHandler));
router.register('PATCH', '/api/admin/users/:id/status', withRole(ADMIN_ROLES, updateUserStatusHandler));
router.register('PATCH', '/api/admin/users/:id/role', withRole(ADMIN_ROLES, updateUserRoleHandler));
router.register('DELETE', '/api/admin/users/:id', withRole(ADMIN_ROLES, deleteUserProfileHandler));
router.register('GET', '/api/admin/reservations', withRole(ADMIN_ROLES, listAdminReservationsHandler));
router.register('PUT', '/api/admin/reservations/:id', withRole(ADMIN_ROLES, updateAdminReservationHandler));
router.register('DELETE', '/api/admin/reservations/:id', withRole(ADMIN_ROLES, deleteAdminReservationHandler));

async function parseRequestBodyIfNeeded(req) {
  const methodsWithBody = ['POST', 'PUT', 'PATCH'];
  if (!methodsWithBody.includes(req.method.toUpperCase())) {
    return {};
  }

  const contentType = (req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return {};
  }

  return parseJsonBody(req);
}

function sanitizePublicPath(urlPath) {
  if (urlPath === '/') {
    return '/index.html';
  }

  if (urlPath.includes('..')) {
    return null;
  }

  return urlPath;
}

function serveStatic(req, res) {
  const safePath = sanitizePublicPath(req.url.split('?')[0]);
  if (!safePath) {
    return false;
  }

  const targetPath = path.join(publicDir, safePath);
  if (!targetPath.startsWith(publicDir)) {
    return false;
  }

  if (!fs.existsSync(targetPath)) {
    return false;
  }

  const stat = fs.statSync(targetPath);
  if (!stat.isFile()) {
    return false;
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = contentTypeByExtension[ext] || 'application/octet-stream';
  const content = fs.readFileSync(targetPath);

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length,
  });
  res.end(content);
  return true;
}

export async function requestListener(req, res) {
  try {
    if (serveStatic(req, res)) {
      return;
    }

    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE_NAME];
    const activeSession = getSession(token);

    const body = await parseRequestBodyIfNeeded(req);

    const context = {
      req,
      res,
      body,
      cookies,
      params: {},
      query: {},
      user: activeSession
        ? {
            id: activeSession.userId,
            role: activeSession.role,
            name: activeSession.name,
            email: activeSession.email,
          }
        : null,
    };

    if (activeSession) {
      touchSession(token);
    }

    const handled = await router.handle(req, res, context);

    if (!handled) {
      sendJson(res, 404, {
        ok: false,
        message: 'Rota nao encontrada.',
      });
    }
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const message = statusCode >= 500 ? 'Erro interno no servidor.' : error.message;

    sendJson(res, statusCode, {
      ok: false,
      message,
    });
  }
}

export { httpError };
