import { Routes } from '@angular/router';
import { authGuard, guestGuard, landingGuard, roleGuard } from './core/guards/auth.guards';
import { AppShellComponent } from './core/layout/app-shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
    title: 'Connexion',
  },
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./features/errors/error-pages.component').then((m) => m.ErrorPageComponent),
    data: {
      code: '403',
      title: 'Accès refusé',
      message: 'Votre rôle ne permet pas d’accéder à cette page.',
    },
  },
  {
    path: 'member',
    component: AppShellComponent,
    canActivate: [authGuard, roleGuard],
    data: { role: 'MEMBER' },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/member/member-dashboard.component').then(
            (m) => m.MemberDashboardComponent,
          ),
        title: 'Accueil',
      },
      {
        path: 'events/organized',
        loadComponent: () =>
          import('./features/member/member-pages.component').then((m) => m.MemberMyEventsComponent),
        title: 'Mes événements',
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./features/member/member-pages.component').then((m) => m.MemberEventsComponent),
        title: 'Événements',
      },
      { path: 'rooms', redirectTo: 'reservations/new', pathMatch: 'full' },
      {
        path: 'reservations/new',
        loadComponent: () =>
          import('./features/reservations/reservation-form.component').then(
            (m) => m.ReservationFormComponent,
          ),
        title: 'Nouvelle réservation',
      },
      {
        path: 'reservations',
        loadComponent: () =>
          import('./features/member/member-pages.component').then(
            (m) => m.MemberReservationsComponent,
          ),
        title: 'Mes réservations',
      },
      {
        path: 'participations',
        loadComponent: () =>
          import('./features/member/member-pages.component').then(
            (m) => m.MemberParticipationsComponent,
          ),
        title: 'Mes participations',
      },
      { path: 'my-events', redirectTo: 'events/organized', pathMatch: 'full' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  {
    path: 'admin',
    component: AppShellComponent,
    canActivate: [authGuard, roleGuard],
    data: { role: 'ADMIN' },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
        title: 'Tableau de bord',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/users/admin-users.component').then((m) => m.AdminUsersComponent),
        title: 'Utilisateurs',
      },
      {
        path: 'rooms',
        loadComponent: () =>
          import('./features/admin/admin-pages.component').then((m) => m.AdminRoomsComponent),
        title: 'Salles',
      },
      {
        path: 'reservations',
        loadComponent: () =>
          import('./features/admin/admin-pages.component').then(
            (m) => m.AdminReservationsComponent,
          ),
        title: 'Réservations',
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./features/admin/admin-pages.component').then((m) => m.AdminEventsComponent),
        title: 'Événements',
      },
      {
        path: 'participations',
        loadComponent: () =>
          import('./features/admin/admin-pages.component').then(
            (m) => m.AdminParticipationsComponent,
          ),
        title: 'Participations',
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '', pathMatch: 'full', canActivate: [landingGuard], children: [] },
  { path: '**', redirectTo: '', pathMatch: 'full' },
];
