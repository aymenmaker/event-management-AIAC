import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { browserStorage } from '../services/browser-storage';
import { RoomService } from '../services/domain.services';
import { ThemeService } from '../services/theme.service';
import { Room, RoomTypeOption, userRoleLabel } from '../models/api.models';
import { BrandComponent } from '../../shared/components/brand.component';
import { IconComponent, IconName } from '../../shared/components/icon.component';

interface NavItem {
  label: string;
  icon: IconName;
  link: string;
  exact?: boolean;
  roomsMenu?: boolean;
}
interface NavGroup {
  label?: string;
  items: NavItem[];
}
interface RoomMenuGroup {
  value: string;
  label: string;
  rooms: Room[];
  remaining: number;
}

const MAX_MENU_ROOMS_PER_TYPE = 5;
const SIDEBAR_STORAGE_KEY = 'aiac.sidebar.reduced';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.admin-shell]': 'isAdmin()',
    '[class.member-shell]': '!isAdmin()',
    '(document:click)': 'closeUserMenuOnOutsideClick($event)',
    '(document:keydown.escape)': 'userMenuOpen.set(false)',
  },
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly roomsApi = inject(RoomService);
  readonly menuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly roomSubmenuOpen = signal(false);
  readonly sidebarReduced = signal(browserStorage.get(SIDEBAR_STORAGE_KEY) === 'true');
  readonly pageTitle = signal('Tableau de bord');
  readonly roomTypes = signal<RoomTypeOption[]>([]);
  readonly activeMenuRooms = signal<Room[]>([]);
  readonly roomsMenuLoading = signal(true);
  readonly roomMenuGroups = computed<RoomMenuGroup[]>(() => {
    const types = this.roomTypes();
    const groups = new Map<string, { value: string; label: string; rooms: Room[] }>();
    for (const room of this.activeMenuRooms()) {
      const type = types.find((option) => option.label === room.type || option.value === room.type);
      const value = type?.value ?? room.type;
      const group = groups.get(value) ?? { value, label: type?.label ?? room.type, rooms: [] };
      group.rooms.push(room);
      groups.set(value, group);
    }
    return [...groups.values()].map((group) => ({
      value: group.value,
      label: group.label,
      rooms: group.rooms.slice(0, MAX_MENU_ROOMS_PER_TYPE),
      remaining: Math.max(0, group.rooms.length - MAX_MENU_ROOMS_PER_TYPE),
    }));
  });
  readonly isAdmin = computed(() => this.auth.hasRole('ADMIN'));
  readonly profileLabel = computed(() => userRoleLabel(this.auth.user()));
  readonly navGroups = computed<NavGroup[]>(() =>
    this.isAdmin()
      ? [
          {
            label: 'PRINCIPAL',
            items: [{ label: 'Tableau de bord', icon: 'dashboard', link: '/admin/dashboard' }],
          },
          {
            label: 'GESTION',
            items: [
              { label: 'Utilisateurs', icon: 'users', link: '/admin/users' },
              { label: 'Salles', icon: 'room', link: '/admin/rooms', roomsMenu: true },
              { label: 'Réservations', icon: 'reservation', link: '/admin/reservations' },
              { label: 'Événements', icon: 'event', link: '/admin/events' },
              { label: 'Participations', icon: 'participation', link: '/admin/participations' },
            ],
          },
        ]
      : [
          {
            items: [
              { label: 'Accueil', icon: 'dashboard', link: '/member/dashboard' },
              { label: 'Événements', icon: 'event', link: '/member/events', exact: true },
              { label: 'Nouvelle réservation', icon: 'plus', link: '/member/reservations/new' },
              {
                label: 'Mes réservations',
                icon: 'reservation',
                link: '/member/reservations',
                exact: true,
              },
              {
                label: 'Mes participations',
                icon: 'participation',
                link: '/member/participations',
              },
              { label: 'Mes événements', icon: 'calendar', link: '/member/events/organized' },
            ],
          },
        ],
  );
  readonly initials = computed(() => {
    const user = this.auth.user();
    return user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() : 'AI';
  });

  constructor() {
    if (this.isAdmin()) {
      this.roomsApi.typeCatalog().subscribe({ next: (types) => this.roomTypes.set(types) });
      this.roomsApi.menuRooms().subscribe({
        next: (rooms) => {
          this.activeMenuRooms.set(rooms);
          this.roomsMenuLoading.set(false);
        },
        error: () => this.roomsMenuLoading.set(false),
      });
    }
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        // Router events never complete: without this, every login re-creates the
        // shell and leaks one more subscription.
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.pageTitle.set(this.deepestTitle(this.router.routerState.snapshot.root));
        this.menuOpen.set(false);
        this.userMenuOpen.set(false);
        this.roomSubmenuOpen.set(false);
      });
  }

  closeRoomsMenu(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('.rooms-toggle')?.focus();
    this.roomSubmenuOpen.set(false);
  }
  closeRoomsOnFocusOut(event: FocusEvent): void {
    const container = event.currentTarget as HTMLElement;
    if (!event.relatedTarget || !container.contains(event.relatedTarget as Node))
      this.roomSubmenuOpen.set(false);
  }
  toggleSidebar(): void {
    this.sidebarReduced.update((value) => !value);
    browserStorage.set(SIDEBAR_STORAGE_KEY, String(this.sidebarReduced()));
  }
  closeUserMenuOnOutsideClick(event: MouseEvent): void {
    if (!this.userMenuOpen()) return;
    const target = event.target as Element | null;
    if (!target?.closest?.('.user-wrap')) this.userMenuOpen.set(false);
  }
  closeNavigation(): void {
    this.roomSubmenuOpen.set(false);
    this.menuOpen.set(false);
  }
  roomsRouteActive(): boolean {
    return this.router.url.startsWith('/admin/rooms');
  }

  private deepestTitle(route: import('@angular/router').ActivatedRouteSnapshot): string {
    let current = route;
    while (current.firstChild) current = current.firstChild;
    return current.title ?? 'AIAC Events';
  }
}
