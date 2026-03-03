import { SESSION_COOKIE_NAME } from '../config/constants.js';
import { getUserProfile, loginUser, registerUser } from '../services/authService.js';
import { createSession, destroySession, getSession } from '../services/sessionService.js';
import { clearCookie, httpError, sendJson, setCookie } from '../utils/http.js';

export async function registerHandler(ctx) {
  const { body, res } = ctx;

  try {
    const user = await registerUser(body);
    sendJson(res, 201, {
      ok: true,
      message: 'Usuario cadastrado com sucesso.',
      user,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
}

export async function loginHandler(ctx) {
  const { body, res } = ctx;

  try {
    const user = await loginUser({
      email: body.email,
      password: body.password,
      role: body.role,
    });
    const session = createSession(user);

    setCookie(res, SESSION_COOKIE_NAME, session.token, {
      maxAgeSeconds: 60 * 60 * 8,
    });

    sendJson(res, 200, {
      ok: true,
      message: 'Login realizado com sucesso.',
      user,
    });
  } catch (error) {
    throw httpError(401, error.message);
  }
}

export async function logoutHandler(ctx) {
  const { cookies, res } = ctx;
  const token = cookies[SESSION_COOKIE_NAME];

  if (token) {
    destroySession(token);
  }

  clearCookie(res, SESSION_COOKIE_NAME);
  sendJson(res, 200, {
    ok: true,
    message: 'Logout realizado.',
  });
}

export async function meHandler(ctx) {
  const { cookies, res } = ctx;
  const token = cookies[SESSION_COOKIE_NAME];

  if (!token) {
    throw httpError(401, 'Sessao nao encontrada.');
  }

  const session = getSession(token);
  if (!session) {
    clearCookie(res, SESSION_COOKIE_NAME);
    throw httpError(401, 'Sessao expirada.');
  }

  const user = await getUserProfile(session.userId);
  if (!user) {
    throw httpError(401, 'Usuario nao encontrado.');
  }

  sendJson(res, 200, {
    ok: true,
    user,
  });
}
