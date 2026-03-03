import crypto from 'node:crypto';
import { env } from '../config/env.js';

const sessions = new Map();

function nowMs() {
  return Date.now();
}

function sessionDurationMs() {
  return env.sessionHours * 60 * 60 * 1000;
}

export function createSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(nowMs() + sessionDurationMs());

  sessions.set(token, {
    token,
    userId: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    expiresAt,
  });

  return sessions.get(token);
}

export function getSession(token) {
  if (!token) {
    return null;
  }

  const session = sessions.get(token);
  if (!session) {
    return null;
  }

  if (new Date(session.expiresAt).getTime() <= nowMs()) {
    sessions.delete(token);
    return null;
  }

  return session;
}

export function destroySession(token) {
  sessions.delete(token);
}

export function touchSession(token) {
  const session = sessions.get(token);
  if (!session) {
    return null;
  }

  session.expiresAt = new Date(nowMs() + sessionDurationMs());
  sessions.set(token, session);
  return session;
}

setInterval(() => {
  const current = nowMs();
  for (const [token, session] of sessions.entries()) {
    if (new Date(session.expiresAt).getTime() <= current) {
      sessions.delete(token);
    }
  }
}, 60 * 1000).unref();
