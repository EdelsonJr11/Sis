import { api } from './api.js';
import { isAdmin, isApprover, state } from './state.js';
import { toIsoFromDateTimeLocal } from './utils.js';
import {
  renderAdminRooms,
  renderAdminReservations,
  renderDetailedReservations,
  renderMyReservations,
  renderNoShow,
  renderNotifications,
  renderOccupancy,
  renderPendingReservations,
  renderReportMetrics,
  renderRoomsAvailability,
  renderRoomsForReservation,
  renderStatusSummary,
  renderUsers,
  showMessage,
} from './ui.js';

export async function saveRoomUpdate(roomId, payload) {
  await api(`/api/rooms/${roomId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function loadRoomsForReservation() {
  try {
    const data = await api('/api/rooms');
    state.rooms = data.rooms || [];
    renderRoomsForReservation(state.rooms);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadRoomsAvailability(useFormValues) {
  let query = '';

  if (useFormValues) {
    const form = document.getElementById('availability-form');
    const formData = new FormData(form);
    const startAt = toIsoFromDateTimeLocal(formData.get('startAt'));
    const endAt = toIsoFromDateTimeLocal(formData.get('endAt'));

    if (startAt && endAt) {
      query = `?startAt=${encodeURIComponent(startAt)}&endAt=${encodeURIComponent(endAt)}`;
    }
  }

  try {
    const data = await api(`/api/rooms${query}`);
    renderRoomsAvailability(data.rooms || []);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadMyReservations() {
  try {
    const data = await api('/api/reservations/mine');
    state.myReservations = data.reservations || [];
    renderMyReservations(state.myReservations);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadPendingReservations() {
  if (!isApprover()) {
    return;
  }

  try {
    const data = await api('/api/reservations/pending');
    renderPendingReservations(data.reservations || []);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadNotifications() {
  try {
    const data = await api('/api/notifications/mine');
    state.notifications = data.notifications || [];
    renderNotifications(state.notifications);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadReports() {
  if (!isApprover()) {
    return;
  }

  const form = document.getElementById('reports-form');
  if (!form) {
    return;
  }

  const formData = new FormData(form);
  const queryParts = [
    `from=${encodeURIComponent(formData.get('from'))}`,
    `to=${encodeURIComponent(formData.get('to'))}`,
  ];

  if (formData.get('status')) {
    queryParts.push(`status=${encodeURIComponent(formData.get('status'))}`);
  }

  const query = queryParts.join('&');

  try {
    const [occupancyData, noShowData, statusData, detailedData] = await Promise.all([
      api(`/api/reports/occupancy?${query}`),
      api(`/api/reports/no-show?${query}`),
      api(`/api/reports/status-summary?${query}`),
      api(`/api/reports/reservations-detailed?${query}`),
    ]);

    renderOccupancy(occupancyData.report.rooms || []);
    renderNoShow(noShowData.report.reservations || []);
    renderStatusSummary(statusData.report.summary || []);
    renderDetailedReservations(detailedData.report.reservations || []);
    renderReportMetrics(detailedData.report.metrics || {});
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadUsers() {
  if (!isAdmin()) {
    return;
  }

  try {
    const data = await api('/api/admin/users');
    state.users = data.users || [];
    renderUsers(state.users);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadAdminRooms() {
  if (!isAdmin()) {
    return;
  }

  try {
    const data = await api('/api/rooms?includeInactive=true');
    state.adminRooms = data.rooms || [];
    renderAdminRooms(state.adminRooms);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadAllAdminReservations() {
  if (!isAdmin()) {
    return;
  }

  try {
    const data = await api('/api/admin/reservations');
    state.adminReservations = data.reservations || [];
    renderAdminReservations(state.adminReservations);
  } catch (error) {
    showMessage('error', error.message);
  }
}

export async function loadInitialData() {
  await Promise.all([
    loadRoomsForReservation(),
    loadMyReservations(),
    loadNotifications(),
    isApprover() ? loadPendingReservations() : Promise.resolve(),
    isAdmin() ? loadUsers() : Promise.resolve(),
    isAdmin() ? loadAdminRooms() : Promise.resolve(),
    isAdmin() ? loadAllAdminReservations() : Promise.resolve(),
  ]);
}
