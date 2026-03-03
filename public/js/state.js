export const state = {
  user: null,
  myReservations: [],
  rooms: [],
  adminRooms: [],
  adminReservations: [],
  users: [],
  notifications: [],
};

export function isApprover() {
  return Boolean(state.user && (state.user.role === 'admin' || state.user.role === 'coordenador'));
}

export function isAdmin() {
  return Boolean(state.user && state.user.role === 'admin');
}
