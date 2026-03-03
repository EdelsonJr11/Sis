import { ALL_SYSTEM_ROLES } from '../config/constants.js';
import { registerUserByAdmin } from '../services/authService.js';
import { deleteUserProfile, listUsers, setUserActive, setUserRole } from '../repositories/userRepository.js';
import { httpError, sendJson } from '../utils/http.js';

function parseUserId(value) {
  const id = Number(value);
  if (!Number.isFinite(id) || id <= 0) {
    throw httpError(400, 'ID de usuario invalido.');
  }
  return id;
}

export async function listUsersHandler(ctx) {
  const users = await listUsers();
  sendJson(ctx.res, 200, {
    ok: true,
    users,
  });
}

export async function createUserByAdminHandler(ctx) {
  const { body, res } = ctx;

  try {
    const user = await registerUserByAdmin({
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role,
    });

    sendJson(res, 201, {
      ok: true,
      message: 'Usuario criado com sucesso pelo administrador.',
      user,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function updateUserStatusHandler(ctx) {
  const { params, body, user, res } = ctx;
  const userId = parseUserId(params.id);

  if (userId === user.id) {
    throw httpError(400, 'Nao e permitido desativar seu proprio usuario.');
  }

  const active = body.active === true;
  const updated = await setUserActive(userId, active);

  if (!updated) {
    throw httpError(404, 'Usuario nao encontrado.');
  }

  sendJson(res, 200, {
    ok: true,
    message: active ? 'Usuario ativado.' : 'Usuario desativado.',
    user: updated,
  });
}

export async function updateUserRoleHandler(ctx) {
  const { params, body, user, res } = ctx;
  const userId = parseUserId(params.id);
  const role = String(body.role || '').toLowerCase();

  if (!ALL_SYSTEM_ROLES.includes(role)) {
    throw httpError(400, 'Perfil invalido.');
  }

  if (userId === user.id && role !== 'admin') {
    throw httpError(400, 'Nao e permitido remover o proprio perfil de administrador.');
  }

  const updated = await setUserRole(userId, role);

  if (!updated) {
    throw httpError(404, 'Usuario nao encontrado.');
  }

  sendJson(res, 200, {
    ok: true,
    message: 'Perfil do usuario atualizado.',
    user: updated,
  });
}

export async function deleteUserProfileHandler(ctx) {
  const { params, user, res } = ctx;
  const userId = parseUserId(params.id);

  if (userId === user.id) {
    throw httpError(400, 'Nao e permitido excluir o proprio perfil de administrador.');
  }

  const deleted = await deleteUserProfile(userId);
  if (!deleted) {
    throw httpError(404, 'Usuario nao encontrado.');
  }

  sendJson(res, 200, {
    ok: true,
    message: 'Perfil excluido com sucesso.',
    user: deleted,
  });
}
