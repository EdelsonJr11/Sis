import { httpError } from '../utils/http.js';

export function requireAuth(ctx) {
  if (!ctx.user) {
    throw httpError(401, 'Voce precisa estar autenticado.');
  }
}

export function requireRole(ctx, roles) {
  requireAuth(ctx);

  if (!roles.includes(ctx.user.role)) {
    throw httpError(403, 'Voce nao tem permissao para esta acao.');
  }
}
