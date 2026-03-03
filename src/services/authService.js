import { ALL_SYSTEM_ROLES, PUBLIC_SIGNUP_ROLES } from '../config/constants.js';
import { createUser, findUserByEmail, findUserById } from '../repositories/userRepository.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const allRoles = new Set(ALL_SYSTEM_ROLES);
const publicSignupRoles = new Set(PUBLIC_SIGNUP_ROLES);

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeRole(role, allowedSet, defaultRole = 'aluno') {
  const selected = (role || defaultRole).toLowerCase();
  if (!allowedSet.has(selected)) {
    return defaultRole;
  }
  return selected;
}

export async function registerUser({ name, email, password, role }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanRole = normalizeRole(role, publicSignupRoles, 'aluno');

  if (cleanName.length < 3) {
    throw new Error('Nome precisa ter no minimo 3 caracteres.');
  }

  if (!validateEmail(cleanEmail)) {
    throw new Error('E-mail invalido.');
  }

  if (cleanPassword.length < 6) {
    throw new Error('Senha precisa ter no minimo 6 caracteres.');
  }

  if (!publicSignupRoles.has(cleanRole)) {
    throw new Error('Perfil invalido para cadastro publico.');
  }

  const existing = await findUserByEmail(cleanEmail);
  if (existing) {
    throw new Error('Ja existe usuario com esse e-mail.');
  }

  const passwordHash = hashPassword(cleanPassword);
  return createUser({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    role: cleanRole,
  });
}

export async function registerUserByAdmin({ name, email, password, role }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanRole = normalizeRole(role, allRoles, 'aluno');

  if (cleanName.length < 3) {
    throw new Error('Nome precisa ter no minimo 3 caracteres.');
  }

  if (!validateEmail(cleanEmail)) {
    throw new Error('E-mail invalido.');
  }

  if (cleanPassword.length < 6) {
    throw new Error('Senha precisa ter no minimo 6 caracteres.');
  }

  if (!allRoles.has(cleanRole)) {
    throw new Error('Perfil invalido.');
  }

  const existing = await findUserByEmail(cleanEmail);
  if (existing) {
    throw new Error('Ja existe usuario com esse e-mail.');
  }

  const passwordHash = hashPassword(cleanPassword);
  return createUser({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    role: cleanRole,
  });
}

export async function loginUser({ email, password, role }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const selectedRole = role ? String(role).trim().toLowerCase() : '';

  if (!cleanEmail || !cleanPassword) {
    throw new Error('Informe e-mail e senha.');
  }

  const user = await findUserByEmail(cleanEmail);
  if (!user || !user.active) {
    throw new Error('Usuario ou senha invalidos.');
  }

  const valid = verifyPassword(cleanPassword, user.password_hash);
  if (!valid) {
    throw new Error('Usuario ou senha invalidos.');
  }

  if (selectedRole && user.role !== selectedRole) {
    throw new Error('Perfil selecionado nao corresponde ao usuario informado.');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function getUserProfile(userId) {
  return findUserById(userId);
}
