import { api } from './api.js';
import {
  loadAdminRooms,
  loadAllAdminReservations,
  loadInitialData,
  loadMyReservations,
  loadNotifications,
  loadPendingReservations,
  loadReports,
  loadRoomsAvailability,
  loadRoomsForReservation,
  loadUsers,
  saveRoomUpdate,
} from './loaders.js';
import { state } from './state.js';
import { isoToDateTimeLocal, toIsoFromDateTimeLocal } from './utils.js';
import { setAuthUI, showMessage } from './ui.js';

const ALLOWED_RESERVATION_STATUSES = [
  'pendente',
  'aprovada',
  'rejeitada',
  'cancelada',
  'checkin',
  'checkout',
  'nao_compareceu',
];

function bindLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password'),
          role: formData.get('role'),
        }),
      });

      state.user = data.user;
      setAuthUI(true);
      form.reset();
      showMessage('success', 'Login realizado com sucesso.');
      await loadInitialData();
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindRegisterForm() {
  const form = document.getElementById('register-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
          role: formData.get('role'),
        }),
      });

      showMessage('success', 'Cadastro realizado. Agora faca login.');
      form.reset();
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindLogoutButton() {
  const button = document.getElementById('logout-btn');
  if (!button) {
    return;
  }

  button.addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => null);
    state.user = null;
    setAuthUI(false);
    showMessage('success', 'Sessao encerrada.');
  });
}

function bindReservationForm() {
  const form = document.getElementById('reservation-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      await api('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          roomId: Number(formData.get('roomId')),
          startAt: toIsoFromDateTimeLocal(formData.get('startAt')),
          endAt: toIsoFromDateTimeLocal(formData.get('endAt')),
          purpose: formData.get('purpose'),
        }),
      });

      showMessage('success', 'Solicitacao enviada para aprovacao.');
      form.reset();
      await Promise.all([loadMyReservations(), loadPendingReservations()]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindAvailabilityForm() {
  const form = document.getElementById('availability-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await loadRoomsAvailability(true);
  });
}

function bindReportsForm() {
  const form = document.getElementById('reports-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await loadReports();
  });
}

function bindNoShowButton() {
  const button = document.getElementById('run-no-show');
  if (!button) {
    return;
  }

  button.addEventListener('click', async () => {
    try {
      const data = await api('/api/system/no-show', { method: 'POST', body: '{}' });
      showMessage('success', data.message || 'No-show processado.');
      await Promise.all([loadMyReservations(), loadPendingReservations(), loadReports()]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindRoomForm() {
  const form = document.getElementById('room-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      await api('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.get('name'),
          code: formData.get('code'),
          roomType: formData.get('roomType'),
          location: formData.get('location'),
          capacity: Number(formData.get('capacity')),
          maintenanceStart: toIsoFromDateTimeLocal(formData.get('maintenanceStart')),
          maintenanceEnd: toIsoFromDateTimeLocal(formData.get('maintenanceEnd')),
          active: formData.get('active') === 'on',
        }),
      });

      showMessage('success', 'Ambiente cadastrado com sucesso.');
      form.reset();
      await Promise.all([loadRoomsForReservation(), loadRoomsAvailability(false), loadAdminRooms()]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindAdminUserForm() {
  const form = document.getElementById('admin-user-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    try {
      await api('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
          role: formData.get('role'),
        }),
      });

      showMessage('success', 'Usuario criado pelo administrador.');
      form.reset();
      await loadUsers();
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindMyReservationsActions() {
  const tbody = document.getElementById('my-reservations-body');
  if (!tbody) {
    return;
  }

  tbody.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }

    const reservationId = Number(button.dataset.id);
    const action = button.dataset.action;

    try {
      if (action === 'cancel') {
        const reason = prompt('Motivo do cancelamento (opcional):') || '';
        await api(`/api/reservations/${reservationId}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        showMessage('success', 'Reserva cancelada.');
      }

      if (action === 'checkin') {
        await api(`/api/reservations/${reservationId}/checkin`, {
          method: 'POST',
          body: '{}',
        });
        showMessage('success', 'Check-in realizado.');
      }

      if (action === 'checkout') {
        const occurrenceDescription = prompt('Descreva ocorrencia (opcional):') || '';
        const severity = occurrenceDescription
          ? prompt('Severidade: baixa, media ou alta', 'media') || 'media'
          : 'media';

        await api(`/api/reservations/${reservationId}/checkout`, {
          method: 'POST',
          body: JSON.stringify({ occurrenceDescription, severity }),
        });
        showMessage('success', 'Check-out realizado.');
      }

      await Promise.all([loadMyReservations(), loadPendingReservations()]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindPendingActions() {
  const tbody = document.getElementById('pending-body');
  if (!tbody) {
    return;
  }

  tbody.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }

    const reservationId = Number(button.dataset.id);
    const action = button.dataset.action;

    try {
      if (action === 'approve') {
        await api(`/api/reservations/${reservationId}/decision`, {
          method: 'POST',
          body: JSON.stringify({ approve: true, reason: '' }),
        });
        showMessage('success', 'Reserva aprovada.');
      }

      if (action === 'reject') {
        const reason = prompt('Motivo da rejeicao:');
        if (!reason) {
          return;
        }

        await api(`/api/reservations/${reservationId}/decision`, {
          method: 'POST',
          body: JSON.stringify({ approve: false, reason }),
        });
        showMessage('success', 'Reserva rejeitada.');
      }

      await Promise.all([loadPendingReservations(), loadMyReservations()]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindNotificationActions() {
  const list = document.getElementById('notifications-list');
  if (!list) {
    return;
  }

  list.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-notification]');
    if (!button) {
      return;
    }

    try {
      await api(`/api/notifications/${Number(button.dataset.notification)}/read`, {
        method: 'POST',
        body: '{}',
      });
      await loadNotifications();
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindUserActions() {
  const usersBody = document.getElementById('users-body');
  if (!usersBody) {
    return;
  }

  usersBody.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-user-action]');
    if (!button) {
      return;
    }

    const userId = Number(button.dataset.userId);
    const action = button.dataset.userAction;

    try {
      if (action === 'toggle-active') {
        const target = state.users.find((item) => item.id === userId);
        if (!target) {
          return;
        }

        await api(`/api/admin/users/${userId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ active: !target.active }),
        });

        showMessage('success', target.active ? 'Usuario desativado.' : 'Usuario ativado.');
        await loadUsers();
      }

      if (action === 'change-role') {
        const select = document.querySelector(`#user-role-${userId}`);
        if (!select) {
          return;
        }

        await api(`/api/admin/users/${userId}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ role: select.value }),
        });

        showMessage('success', 'Perfil de usuario atualizado.');
        await loadUsers();
      }

      if (action === 'delete-profile') {
        const confirmed = confirm('Deseja excluir este perfil? Esta acao remove o usuario e suas reservas vinculadas.');
        if (!confirmed) {
          return;
        }

        await api(`/api/admin/users/${userId}`, {
          method: 'DELETE',
        });

        showMessage('success', 'Perfil excluido com sucesso.');
        await loadUsers();
      }
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindAdminRoomActions() {
  const tbody = document.getElementById('admin-rooms-body');
  if (!tbody) {
    return;
  }

  tbody.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-room-action]');
    if (!button) {
      return;
    }

    const roomId = Number(button.dataset.roomId);
    const action = button.dataset.roomAction;
    const room = state.adminRooms.find((item) => item.id === roomId);
    if (!room) {
      return;
    }

    try {
      if (action === 'toggle-active') {
        await saveRoomUpdate(roomId, {
          name: room.name,
          code: room.code,
          roomType: room.room_type,
          location: room.location,
          capacity: Number(room.capacity),
          active: !room.active,
          maintenanceStart: room.maintenance_start,
          maintenanceEnd: room.maintenance_end,
        });
        showMessage('success', room.active ? 'Ambiente desativado.' : 'Ambiente ativado.');
      }

      if (action === 'edit-room') {
        const name = prompt('Nome do ambiente:', room.name);
        if (!name) {
          return;
        }

        const location = prompt('Localizacao:', room.location) || room.location;
        const capacityRaw = prompt('Capacidade:', String(room.capacity));
        const capacity = Number(capacityRaw);
        if (!Number.isFinite(capacity) || capacity < 0) {
          showMessage('error', 'Capacidade invalida.');
          return;
        }

        const maintenanceStartLocal = prompt(
          'Inicio manutencao (AAAA-MM-DDTHH:MM) - opcional:',
          isoToDateTimeLocal(room.maintenance_start)
        );
        const maintenanceEndLocal = prompt(
          'Fim manutencao (AAAA-MM-DDTHH:MM) - opcional:',
          isoToDateTimeLocal(room.maintenance_end)
        );

        await saveRoomUpdate(roomId, {
          name,
          code: room.code,
          roomType: room.room_type,
          location,
          capacity,
          active: room.active,
          maintenanceStart: toIsoFromDateTimeLocal(maintenanceStartLocal),
          maintenanceEnd: toIsoFromDateTimeLocal(maintenanceEndLocal),
        });

        showMessage('success', 'Ambiente atualizado.');
      }

      await Promise.all([loadAdminRooms(), loadRoomsForReservation(), loadRoomsAvailability(false)]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

function bindAdminReservationActions() {
  const tbody = document.getElementById('admin-reservations-body');
  if (!tbody) {
    return;
  }

  tbody.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-admin-reservation-action]');
    if (!button) {
      return;
    }

    const reservationId = Number(button.dataset.reservationId);
    const action = button.dataset.adminReservationAction;
    const reservation = state.adminReservations.find((item) => item.id === reservationId);
    if (!reservation) {
      return;
    }

    try {
      if (action === 'delete') {
        const confirmed = confirm('Deseja realmente excluir esta reserva?');
        if (!confirmed) {
          return;
        }

        await api(`/api/admin/reservations/${reservationId}`, {
          method: 'DELETE',
        });

        showMessage('success', 'Reserva excluida com sucesso.');
      }

      if (action === 'edit') {
        const roomIdRaw = prompt('ID da sala/laboratorio:', String(reservation.room_id));
        if (!roomIdRaw) {
          return;
        }

        const roomId = Number(roomIdRaw);
        if (!Number.isFinite(roomId) || roomId <= 0) {
          showMessage('error', 'ID da sala invalido.');
          return;
        }

        const startAtLocal = prompt(
          'Data/hora de inicio (AAAA-MM-DDTHH:MM):',
          isoToDateTimeLocal(reservation.start_at)
        );
        if (!startAtLocal) {
          return;
        }

        const endAtLocal = prompt('Data/hora de fim (AAAA-MM-DDTHH:MM):', isoToDateTimeLocal(reservation.end_at));
        if (!endAtLocal) {
          return;
        }

        const purpose = prompt('Finalidade:', reservation.purpose || '');
        if (!purpose) {
          return;
        }

        const statusRaw = prompt(
          `Status (${ALLOWED_RESERVATION_STATUSES.join(', ')}):`,
          String(reservation.status || 'pendente')
        );
        if (!statusRaw) {
          return;
        }

        const status = String(statusRaw).trim().toLowerCase();
        if (!ALLOWED_RESERVATION_STATUSES.includes(status)) {
          showMessage('error', 'Status invalido.');
          return;
        }

        await api(`/api/admin/reservations/${reservationId}`, {
          method: 'PUT',
          body: JSON.stringify({
            roomId,
            startAt: toIsoFromDateTimeLocal(startAtLocal),
            endAt: toIsoFromDateTimeLocal(endAtLocal),
            purpose,
            status,
          }),
        });

        showMessage('success', 'Reserva atualizada com sucesso.');
      }

      await Promise.all([
        loadAllAdminReservations(),
        loadMyReservations(),
        loadPendingReservations(),
        loadRoomsAvailability(false),
      ]);
    } catch (error) {
      showMessage('error', error.message);
    }
  });
}

export function bindForms() {
  bindLoginForm();
  bindRegisterForm();
  bindLogoutButton();
  bindReservationForm();
  bindAvailabilityForm();
  bindReportsForm();
  bindNoShowButton();
  bindRoomForm();
  bindAdminUserForm();
  bindMyReservationsActions();
  bindPendingActions();
  bindNotificationActions();
  bindUserActions();
  bindAdminRoomActions();
  bindAdminReservationActions();
}
