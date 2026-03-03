import { api } from './js/api.js';
import { bindForms } from './js/forms.js';
import {
  loadAdminRooms,
  loadAllAdminReservations,
  loadInitialData,
  loadMyReservations,
  loadNotifications,
  loadPendingReservations,
  loadReports,
  loadRoomsAvailability,
  loadUsers,
} from './js/loaders.js';
import { isAdmin, isApprover, state } from './js/state.js';
import { setAuthUI, setDefaultReportRange } from './js/ui.js';

function setupTabs() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', async () => {
      document.querySelectorAll('.tab').forEach((btn) => btn.classList.remove('active'));
      tab.classList.add('active');

      const selected = tab.dataset.tab;
      document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.remove('active'));
      document.getElementById(`tab-${selected}`)?.classList.add('active');

      if (selected === 'minhas') {
        await loadMyReservations();
      }

      if (selected === 'salas') {
        await loadRoomsAvailability(false);
      }

      if (selected === 'pendentes' && isApprover()) {
        await loadPendingReservations();
      }

      if (selected === 'notificacoes') {
        await loadNotifications();
      }

      if (selected === 'admin' && isAdmin()) {
        await Promise.all([loadUsers(), loadAdminRooms(), loadAllAdminReservations()]);
      }

      if (selected === 'relatorios' && isApprover()) {
        await loadReports();
      }
    });
  });
}

async function bootstrap() {
  setupTabs();
  bindForms();
  setDefaultReportRange();

  try {
    const data = await api('/api/auth/me');
    state.user = data.user;
    setAuthUI(true);
    await loadInitialData();
  } catch {
    setAuthUI(false);
  }
}

bootstrap();
