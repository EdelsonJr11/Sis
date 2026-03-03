import { ROLE_LABELS } from './constants.js';
import { authPanel, appPanel, messageContainer, userBar, userNameEl } from './dom.js';
import { isAdmin, isApprover, state } from './state.js';
import { formatDate, toLocalDateInput } from './utils.js';

export function showMessage(type, text) {
  if (!messageContainer) {
    return;
  }

  const div = document.createElement('div');
  div.className = `message ${type}`;
  div.textContent = text;
  messageContainer.prepend(div);
  setTimeout(() => div.remove(), 7000);
}

export function setAuthUI(loggedIn) {
  authPanel.classList.toggle('hidden', loggedIn);
  appPanel.classList.toggle('hidden', !loggedIn);
  userBar.classList.toggle('hidden', !loggedIn);

  if (loggedIn && state.user) {
    const roleLabel = ROLE_LABELS[state.user.role] || state.user.role;
    userNameEl.textContent = `${state.user.name} - ${roleLabel}`;
  }

  document.querySelectorAll('.approver-only').forEach((el) => {
    el.classList.toggle('hidden', !isApprover());
  });

  document.querySelectorAll('.admin-only').forEach((el) => {
    el.classList.toggle('hidden', !isAdmin());
  });
}

export function setDefaultReportRange() {
  const form = document.getElementById('reports-form');
  if (!form) {
    return;
  }

  const fromInput = form.querySelector('input[name="from"]');
  const toInput = form.querySelector('input[name="to"]');
  if (!fromInput || !toInput) {
    return;
  }

  const today = new Date();
  const before = new Date();
  before.setDate(today.getDate() - 30);

  fromInput.value = toLocalDateInput(before);
  toInput.value = toLocalDateInput(today);
}

export function renderRoomsForReservation(rooms) {
  const select = document.getElementById('reservation-room');
  if (!select) {
    return;
  }

  select.innerHTML = '';

  for (const room of rooms) {
    const option = document.createElement('option');
    option.value = room.id;
    option.textContent = `${room.code} - ${room.name} (${room.location})`;
    select.appendChild(option);
  }
}

export function renderRoomsAvailability(rooms) {
  const tbody = document.getElementById('rooms-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const room of rooms) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${room.code}</td>
      <td>${room.name}</td>
      <td>${room.room_type}</td>
      <td>${room.location}</td>
      <td>${room.capacity}</td>
      <td>${room.available ? 'Sim' : 'Nao'}</td>
    `;
    tbody.appendChild(tr);
  }
}

function reservationActions(reservation) {
  const actions = [];

  if (reservation.status === 'pendente' || reservation.status === 'aprovada') {
    actions.push(`<button class="secondary" data-action="cancel" data-id="${reservation.id}">Cancelar</button>`);
  }

  if (reservation.status === 'aprovada') {
    actions.push(`<button class="ok" data-action="checkin" data-id="${reservation.id}">Check-in</button>`);
  }

  if (reservation.status === 'checkin') {
    actions.push(`<button class="warn" data-action="checkout" data-id="${reservation.id}">Check-out</button>`);
  }

  return actions.length ? `<div class="actions">${actions.join('')}</div>` : '-';
}

export function renderMyReservations(reservations) {
  const tbody = document.getElementById('my-reservations-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const reservation of reservations) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${reservation.id}</td>
      <td>${reservation.room_name}</td>
      <td>${formatDate(reservation.start_at)}</td>
      <td>${formatDate(reservation.end_at)}</td>
      <td>${reservation.status}</td>
      <td>${reservationActions(reservation)}</td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderPendingReservations(reservations) {
  const tbody = document.getElementById('pending-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const reservation of reservations) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${reservation.id}</td>
      <td>${reservation.user_name}<br><small>${reservation.user_email}</small></td>
      <td>${reservation.room_name}</td>
      <td>${formatDate(reservation.start_at)}</td>
      <td>${formatDate(reservation.end_at)}</td>
      <td>${reservation.purpose}</td>
      <td>
        <div class="actions">
          <button class="ok" data-action="approve" data-id="${reservation.id}">Aprovar</button>
          <button class="danger" data-action="reject" data-id="${reservation.id}">Rejeitar</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderNotifications(notifications) {
  const list = document.getElementById('notifications-list');
  if (!list) {
    return;
  }

  const unread = notifications.filter((item) => !item.read_at);
  list.innerHTML = '';

  if (unread.length === 0) {
    const li = document.createElement('li');
    li.innerHTML = '<strong>Sem notificacoes pendentes</strong><p>Todas as notificacoes ja foram lidas.</p>';
    list.appendChild(li);
    return;
  }

  for (const notification of unread) {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${notification.title}</strong>
      <p>${notification.message}</p>
      <div class="meta">${formatDate(notification.created_at)} | Nao lida</div>
      <button class="secondary" data-notification="${notification.id}">Marcar como lida</button>
    `;
    list.appendChild(li);
  }
}

export function renderOccupancy(rows) {
  const tbody = document.getElementById('occupancy-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.room_name}</td>
      <td>${row.total_reservas}</td>
      <td>${row.confirmadas}</td>
      <td>${row.no_show}</td>
      <td>${row.horas_reservadas}</td>
      <td>${row.taxa_ocupacao_percentual}</td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderNoShow(rows) {
  const tbody = document.getElementById('no-show-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.id}</td>
      <td>${row.user_name}</td>
      <td>${row.room_name}</td>
      <td>${formatDate(row.start_at)}</td>
      <td>${formatDate(row.end_at)}</td>
      <td>${row.purpose}</td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderStatusSummary(rows) {
  const tbody = document.getElementById('status-summary-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${row.status}</td><td>${row.total}</td>`;
    tbody.appendChild(tr);
  }
}

export function renderReportMetrics(metrics) {
  const totalReservasEl = document.getElementById('metric-total-reservas');
  const totalUsuariosEl = document.getElementById('metric-total-usuarios');
  const totalHorasEl = document.getElementById('metric-total-horas');

  if (!totalReservasEl || !totalUsuariosEl || !totalHorasEl) {
    return;
  }

  totalReservasEl.textContent = String(metrics.total_reservas || 0);
  totalUsuariosEl.textContent = String(metrics.total_usuarios || 0);
  totalHorasEl.textContent = String(metrics.total_horas || 0);
}

export function renderDetailedReservations(rows) {
  const tbody = document.getElementById('detailed-reservations-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="9">Nenhuma reserva encontrada para os filtros selecionados.</td>';
    tbody.appendChild(tr);
    return;
  }

  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.id}</td>
      <td>${row.user_name}<br><small>${row.user_email}</small></td>
      <td>${ROLE_LABELS[row.user_role] || row.user_role}</td>
      <td>${row.room_name}<br><small>${row.room_code}</small></td>
      <td>${formatDate(row.start_at)}</td>
      <td>${formatDate(row.end_at)}</td>
      <td>${row.duration_hours}</td>
      <td>${row.status}</td>
      <td>${row.purpose || '-'}</td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderUsers(users) {
  const tbody = document.getElementById('users-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const user of users) {
    const isSelf = state.user && user.id === state.user.id;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${user.id}</td>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>
        <select id="user-role-${user.id}">
          <option value="aluno" ${user.role === 'aluno' ? 'selected' : ''}>Aluno</option>
          <option value="professor" ${user.role === 'professor' ? 'selected' : ''}>Professor</option>
          <option value="servidor" ${user.role === 'servidor' ? 'selected' : ''}>Servidor</option>
          <option value="coordenador" ${user.role === 'coordenador' ? 'selected' : ''}>Coordenador</option>
          <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrador</option>
        </select>
      </td>
      <td>${user.active ? 'Sim' : 'Nao'}</td>
      <td>
        <div class="actions">
          <button class="secondary" data-user-action="change-role" data-user-id="${user.id}" ${isSelf ? 'disabled' : ''}>Trocar perfil</button>
          <button class="${user.active ? 'danger' : 'ok'}" data-user-action="toggle-active" data-user-id="${user.id}" ${isSelf ? 'disabled' : ''}>
            ${user.active ? 'Desativar' : 'Ativar'}
          </button>
          <button class="danger" data-user-action="delete-profile" data-user-id="${user.id}" ${isSelf ? 'disabled' : ''}>Excluir perfil</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderAdminRooms(rooms) {
  const tbody = document.getElementById('admin-rooms-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  for (const room of rooms) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${room.id}</td>
      <td>${room.code}</td>
      <td>${room.name}</td>
      <td>${room.room_type}</td>
      <td>${room.location}</td>
      <td>${room.active ? 'Ativo' : 'Inativo'}</td>
      <td>
        <div class="actions">
          <button class="secondary" data-room-action="edit-room" data-room-id="${room.id}">Editar</button>
          <button class="${room.active ? 'danger' : 'ok'}" data-room-action="toggle-active" data-room-id="${room.id}">
            ${room.active ? 'Desativar' : 'Ativar'}
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

export function renderAdminReservations(reservations) {
  const tbody = document.getElementById('admin-reservations-body');
  if (!tbody) {
    return;
  }

  tbody.innerHTML = '';

  if (!reservations.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="8">Nenhuma reserva cadastrada no momento.</td>';
    tbody.appendChild(tr);
    return;
  }

  for (const reservation of reservations) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${reservation.id}</td>
      <td>${reservation.user_name}<br><small>${reservation.user_email}</small></td>
      <td>${reservation.room_name}<br><small>${reservation.room_code}</small></td>
      <td>${formatDate(reservation.start_at)}</td>
      <td>${formatDate(reservation.end_at)}</td>
      <td>${reservation.status}</td>
      <td>${reservation.purpose || '-'}</td>
      <td>
        <div class="actions">
          <button class="secondary" data-admin-reservation-action="edit" data-reservation-id="${reservation.id}">Editar</button>
          <button class="danger" data-admin-reservation-action="delete" data-reservation-id="${reservation.id}">Excluir</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  }
}
