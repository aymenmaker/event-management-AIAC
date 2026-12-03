export const API_ROUTES = {
  auth: { login: '/auth/login', register: '/auth/register', me: '/auth/me' },
  adminUsers: {
    root: '/admin/users',
    byId: (id: number) => `/admin/users/${id}`,
    status: (id: number) => `/admin/users/${id}/status`,
  },
  rooms: {
    root: '/rooms',
    menu: '/rooms/menu',
    types: '/rooms/types',
    typeCatalog: '/rooms/types/catalog',
    byId: (id: number) => `/rooms/${id}`,
    availability: (id: number) => `/rooms/${id}/availability`,
  },
  reservations: {
    root: '/reservations',
    mine: '/reservations/my',
    byId: (id: number) => `/reservations/${id}`,
    decision: (id: number) => `/reservations/${id}/decision`,
  },
  events: {
    root: '/events',
    history: '/events/history',
    byId: (id: number) => `/events/${id}`,
    cancel: (id: number) => `/events/${id}/cancel`,
    participants: (id: number) => `/events/${id}/participants`,
  },
  participations: {
    root: '/participations',
    mine: '/participations/my',
    event: (id: number) => `/participations/events/${id}`,
  },
  dashboard: {
    summary: '/admin/dashboard/summary',
    calendar: '/admin/dashboard/room-calendar',
    roomUsage: '/admin/dashboard/room-usage',
  },
} as const;
