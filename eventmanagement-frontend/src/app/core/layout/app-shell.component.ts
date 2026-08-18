import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { RoomService } from '../services/domain.services';
import { Room, RoomTypeOption, userRoleLabel } from '../models/api.models';
import { BrandComponent } from '../../shared/components/brand.component';
import { IconComponent, IconName } from '../../shared/components/icon.component';

interface NavItem { label: string; icon: IconName; link: string; exact?: boolean; roomsMenu?: boolean; }
interface NavGroup { label?: string; items: NavItem[]; }
interface RoomMenuGroup { value: string; label: string; rooms: Room[]; remaining: number; }

const MAX_MENU_ROOMS_PER_TYPE = 5;

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.admin-shell]': 'isAdmin()', '[class.member-shell]': '!isAdmin()' },
  template: `
    <div class="shell">
      <aside class="sidebar" [class.open]="menuOpen()" [class.reduced]="sidebarReduced()" [attr.aria-label]="isAdmin() ? 'Navigation administrateur' : 'Navigation utilisateur'">
        <div class="side-head">
          <app-brand [variant]="sidebarReduced() ? 'white-symbol' : 'white'" />
          <button class="close" (click)="menuOpen.set(false)" aria-label="Fermer le menu">×</button>
        </div>
        <button class="reduce" (click)="sidebarReduced.update(value => !value)" [attr.aria-label]="sidebarReduced() ? 'Agrandir la barre latérale' : 'Réduire la barre latérale'">
          <span aria-hidden="true">{{ sidebarReduced() ? '›' : '‹' }}</span>
        </button>
        <nav aria-label="Navigation principale">
          @for (group of navGroups(); track group.label ?? 'main') {
            @if (group.label) { <span class="nav-group">{{ group.label }}</span> }
            @for (item of group.items; track item.link) {
              @if (item.roomsMenu) {
                <div class="rooms-nav" (mouseenter)="roomSubmenuOpen.set(true)" (mouseleave)="roomSubmenuOpen.set(false)" (focusin)="roomSubmenuOpen.set(true)" (focusout)="closeRoomsOnFocusOut($event)" (keydown.escape)="closeRoomsMenu($event)">
                  <div class="rooms-entry">
                    <a class="nav-link rooms-main-link" [class.active]="roomsRouteActive()" [routerLink]="item.link" [queryParams]="{}" [attr.title]="sidebarReduced() ? item.label : null" (click)="closeNavigation()">
                      <app-icon [name]="item.icon" /><span class="nav-label">{{ item.label }}</span>
                    </a>
                    <button type="button" class="rooms-toggle" [attr.aria-expanded]="roomSubmenuOpen()" aria-haspopup="menu" aria-controls="admin-rooms-menu" [attr.aria-label]="roomSubmenuOpen() ? 'Masquer le sous-menu Salles' : 'Afficher le sous-menu Salles'" (click)="roomSubmenuOpen.update(open => !open)">
                      <span class="chevron" aria-hidden="true">›</span>
                    </button>
                  </div>
                  @if (roomSubmenuOpen()) {
                    <div id="admin-rooms-menu" class="rooms-submenu" role="menu" aria-label="Salles disponibles">
                      <a role="menuitem" routerLink="/admin/rooms" [queryParams]="{}" (click)="closeNavigation()">Toutes les salles</a>
                      @if (roomsMenuLoading()) {
                        <span class="room-menu-state">Chargement des salles…</span>
                      } @else if (!roomMenuGroups().length) {
                        <span class="room-menu-state">Aucune salle active</span>
                      }
                      @for (group of roomMenuGroups(); track group.value) {
                        <div class="room-menu-group" role="group" [attr.aria-label]="group.label">
                          <a class="room-type-link" role="menuitem" routerLink="/admin/rooms" [queryParams]="{ type: group.value, page: 0 }" (click)="closeNavigation()">{{ group.label }}</a>
                          @for (room of group.rooms; track room.id) {
                            <a class="room-number-link" role="menuitem" routerLink="/admin/rooms" [queryParams]="{ room: room.number, page: 0 }" (click)="closeNavigation()">{{ room.number }}</a>
                          }
                          @if (group.remaining > 0) {
                            <a class="room-more-link" role="menuitem" routerLink="/admin/rooms" [queryParams]="{ type: group.value, page: 0 }" (click)="closeNavigation()">+ {{ group.remaining }} autres</a>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              } @else {
                <a class="nav-link" [routerLink]="item.link" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact ?? false }" [attr.title]="sidebarReduced() ? item.label : null" (click)="menuOpen.set(false)">
                  <app-icon [name]="item.icon" /><span class="nav-label">{{ item.label }}</span>
                </a>
              }
            }
          }
        </nav>
        <div class="side-foot"><span>{{ isAdmin() ? 'Espace administration' : 'Espace utilisateur' }}</span><small>AIAC Events</small></div>
      </aside>
      @if (menuOpen()) { <button class="overlay" (click)="menuOpen.set(false)" aria-label="Fermer le menu"></button> }
      <div class="workspace">
        <header class="topbar">
          <div class="topbar-start">
            <button class="menu" (click)="menuOpen.set(true)" aria-label="Ouvrir le menu"><app-icon name="menu" /></button>
            <app-brand class="topbar-symbol" variant="color-symbol" />
            <div class="page-name"><span class="route-line"></span><div><small>{{ isAdmin() ? 'Administration' : 'Mon espace' }}</small><strong>{{ pageTitle() }}</strong></div></div>
          </div>
          <div class="user-wrap">
            <button class="user-trigger" (click)="userMenuOpen.update(value => !value)" [attr.aria-expanded]="userMenuOpen()" aria-haspopup="menu" aria-label="Ouvrir le menu utilisateur">
              <span class="avatar">{{ initials() }}</span><span class="user-copy"><strong>{{ auth.user()?.fullName }}</strong><small>{{ profileLabel() }}</small></span><app-icon name="chevron-down" />
            </button>
            @if (userMenuOpen()) {
              <div class="user-menu" role="menu"><div><strong>{{ auth.user()?.fullName }}</strong><small>{{ auth.user()?.email }}</small><small>{{ profileLabel() }}</small></div><button role="menuitem" (click)="auth.logout()"><app-icon name="logout" />Déconnexion</button></div>
            }
          </div>
        </header>
        <main class="page-content"><router-outlet /></main>
      </div>
    </div>`,
  styles: [`
    :host{display:block}.shell{min-height:100vh}.sidebar{position:fixed;inset:0 auto 0 0;width:274px;background:var(--aiac-navy);color:#fff;padding:1.2rem;display:flex;flex-direction:column;z-index:50;transition:width .22s,transform .22s;overflow:visible}.side-head{height:75px;padding:.15rem .25rem 1rem;border-bottom:1px solid rgba(255,255,255,.11)}.side-head app-brand{width:210px;height:58px}.reduce{position:absolute;right:-13px;top:91px;width:27px;height:27px;border:1px solid var(--aiac-border);border-radius:50%;background:#fff;color:var(--aiac-navy);font-size:1.2rem;line-height:1;box-shadow:0 3px 9px #0b1f3a22}.sidebar nav{display:grid;gap:.28rem;margin-top:1.15rem;overflow:visible}.nav-group{margin:.85rem .75rem .25rem;color:#8295aa;font-size:.65rem;font-weight:800;letter-spacing:.13em}.nav-group:first-child{margin-top:0}.nav-link{width:100%;display:flex;align-items:center;gap:.8rem;min-height:44px;padding:.65rem .75rem;border:0;border-radius:10px;background:transparent;color:#cbd6e2;text-decoration:none;text-align:left;font-size:.9rem;font-weight:650}.nav-link:hover,.nav-link.active{background:rgba(69,139,199,.2);color:#fff}.nav-link.active{box-shadow:inset 3px 0 var(--aiac-red)}.nav-link app-icon{width:20px;height:20px}.rooms-nav{position:relative}.rooms-entry{display:flex;align-items:stretch}.rooms-main-link{width:auto;min-width:0;flex:1;border-radius:10px 0 0 10px}.rooms-toggle{display:grid;place-items:center;flex:0 0 38px;border:0;border-radius:0 10px 10px 0;background:transparent;color:#cbd6e2}.rooms-entry:hover .rooms-main-link,.rooms-entry:hover .rooms-toggle,.rooms-toggle:hover,.rooms-toggle:focus-visible{background:rgba(69,139,199,.2);color:#fff}.rooms-toggle .chevron{font-size:1.2rem;transition:transform .16s}.rooms-toggle[aria-expanded="true"] .chevron{transform:rotate(90deg)}.rooms-submenu{position:absolute;left:calc(100% + .7rem);top:0;width:270px;max-height:min(70vh,520px);overflow:auto;padding:.45rem;background:#fff;border:1px solid var(--aiac-border);border-radius:12px;box-shadow:0 18px 55px rgba(5,18,34,.25);z-index:80}.rooms-submenu a{display:block;padding:.56rem .7rem;border-radius:8px;color:var(--aiac-text);font-size:.84rem;text-decoration:none}.rooms-submenu a:hover,.rooms-submenu a:focus-visible{background:var(--aiac-light-blue);color:var(--aiac-blue)}.room-menu-group{padding:.32rem 0;border-top:1px solid var(--aiac-border)}.room-type-link{font-weight:800;color:var(--aiac-navy)!important}.room-number-link,.room-more-link{padding-block:.4rem!important;padding-left:1.3rem!important}.room-number-link{font-weight:700}.room-more-link{color:var(--aiac-blue)!important;font-size:.78rem!important}.room-menu-state{display:block;padding:.7rem;color:var(--aiac-muted);font-size:.8rem}.side-foot{display:grid;margin-top:auto;padding:.95rem .75rem 0;border-top:1px solid rgba(255,255,255,.1);color:#d5dfe9;font-size:.82rem}.side-foot small{color:#8295aa}.workspace{margin-left:274px;min-height:100vh;transition:margin-left .22s}.sidebar.reduced{width:84px;padding-inline:.75rem}.sidebar.reduced~.workspace{margin-left:84px}.sidebar.reduced .side-head{display:flex;justify-content:center;padding-inline:0}.sidebar.reduced .side-head app-brand{width:46px;height:46px}.sidebar.reduced .nav-label,.sidebar.reduced .nav-group,.sidebar.reduced .side-foot{display:none}.sidebar.reduced nav{gap:.42rem}.sidebar.reduced .nav-link{justify-content:center;padding-inline:.6rem}.sidebar.reduced .rooms-toggle{display:none}.topbar{position:sticky;top:0;z-index:30;height:76px;padding:0 clamp(1rem,2.2vw,2rem);display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.96);backdrop-filter:blur(12px);border-bottom:1px solid var(--aiac-border)}.topbar-start{display:flex;align-items:center;gap:.75rem}.page-name{display:flex;align-items:center;gap:.65rem}.page-name>div{display:grid;line-height:1.15}.page-name small{color:var(--aiac-muted);font-size:.68rem;text-transform:uppercase;letter-spacing:.08em}.route-line{width:3px;height:30px;border-radius:3px;background:var(--aiac-red)}.page-content{max-width:1500px;margin:auto;padding:clamp(1rem,2.5vw,2rem)}.member-shell .page-content{max-width:1260px;padding-top:clamp(1.4rem,3vw,2.6rem)}.menu,.close,.overlay,.topbar-symbol{display:none;border:0}.menu{background:transparent;padding:.4rem}.close{background:transparent;color:#fff;font-size:1.7rem}
    @media(max-width:900px){.sidebar,.sidebar.reduced{width:min(292px,88vw);padding:1.2rem;transform:translateX(-100%);overflow-y:auto}.sidebar.open{transform:none;box-shadow:12px 0 40px rgba(0,0,0,.25)}.sidebar.reduced~.workspace,.workspace{margin-left:0}.sidebar.reduced .side-head{justify-content:space-between;padding:.15rem .25rem 1rem}.sidebar.reduced .side-head app-brand{width:210px;height:58px}.sidebar.reduced .nav-label,.sidebar.reduced .nav-group,.sidebar.reduced .side-foot{display:initial}.sidebar.reduced .nav-link{justify-content:flex-start;padding:.65rem .75rem}.sidebar.reduced .rooms-toggle{display:grid}.reduce{display:none}.menu,.close{display:inline-flex}.topbar-symbol{display:block;width:38px;height:38px}.side-head{display:flex;justify-content:space-between}.overlay{display:block;position:fixed;inset:0;background:rgba(5,18,34,.55);z-index:40}.topbar{padding-inline:1rem}.rooms-submenu{position:static;width:100%;max-height:none;margin:.25rem 0 .4rem;padding:.3rem;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.08);box-shadow:none}.rooms-submenu a{color:#d8e3ed;padding-left:2.9rem}.rooms-submenu a:hover,.rooms-submenu a:focus-visible{background:rgba(69,139,199,.2);color:#fff}}
    @media(max-width:560px){.topbar{height:66px}.topbar-symbol{display:none}.page-name small,.user-copy,.user-trigger>app-icon{display:none}.page-name strong{font-size:.9rem}.user-menu{position:fixed;right:1rem;top:62px;width:min(280px,calc(100vw - 2rem))}}
  `],
})
export class AppShellComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly roomsApi = inject(RoomService);
  readonly menuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly roomSubmenuOpen = signal(false);
  readonly sidebarReduced = signal(false);
  readonly pageTitle = signal('Tableau de bord');
  readonly roomTypes = signal<RoomTypeOption[]>([]);
  readonly activeMenuRooms = signal<Room[]>([]);
  readonly roomsMenuLoading = signal(true);
  readonly roomMenuGroups = computed<RoomMenuGroup[]>(() => {
    const types = this.roomTypes();
    const groups = new Map<string, { value: string; label: string; rooms: Room[] }>();
    for (const room of this.activeMenuRooms()) {
      const type = types.find(option => option.label === room.type || option.value === room.type);
      const value = type?.value ?? room.type;
      const group = groups.get(value) ?? { value, label: type?.label ?? room.type, rooms: [] };
      group.rooms.push(room);
      groups.set(value, group);
    }
    return [...groups.values()].map(group => ({
      value: group.value,
      label: group.label,
      rooms: group.rooms.slice(0, MAX_MENU_ROOMS_PER_TYPE),
      remaining: Math.max(0, group.rooms.length - MAX_MENU_ROOMS_PER_TYPE),
    }));
  });
  readonly isAdmin = computed(() => this.auth.hasRole('ADMIN'));
  readonly profileLabel = computed(() => userRoleLabel(this.auth.user()));
  readonly navGroups = computed<NavGroup[]>(() => this.isAdmin() ? [
    { label: 'PRINCIPAL', items: [{ label: 'Tableau de bord', icon: 'dashboard', link: '/admin/dashboard' }] },
    { label: 'GESTION', items: [
      { label: 'Utilisateurs', icon: 'users', link: '/admin/users' },
      { label: 'Salles', icon: 'room', link: '/admin/rooms', roomsMenu: true },
      { label: 'Réservations', icon: 'reservation', link: '/admin/reservations' },
      { label: 'Événements', icon: 'event', link: '/admin/events' },
      { label: 'Participations', icon: 'participation', link: '/admin/participations' },
    ] },
  ] : [{ items: [
    { label: 'Accueil', icon: 'dashboard', link: '/member/dashboard' },
    { label: 'Événements', icon: 'event', link: '/member/events', exact: true },
    { label: 'Nouvelle réservation', icon: 'plus', link: '/member/reservations/new' },
    { label: 'Mes réservations', icon: 'reservation', link: '/member/reservations', exact: true },
    { label: 'Mes participations', icon: 'participation', link: '/member/participations' },
    { label: 'Mes événements', icon: 'calendar', link: '/member/events/organized' },
  ] }]);
  readonly initials = computed(() => { const user = this.auth.user(); return user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() : 'AI'; });

  constructor() {
    if (this.isAdmin()) {
      this.roomsApi.typeCatalog().subscribe({ next: types => this.roomTypes.set(types) });
      this.roomsApi.menuRooms().subscribe({
        next: rooms => { this.activeMenuRooms.set(rooms); this.roomsMenuLoading.set(false); },
        error: () => this.roomsMenuLoading.set(false),
      });
    }
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe(() => {
      this.pageTitle.set(this.deepestTitle(this.router.routerState.snapshot.root));
      this.menuOpen.set(false);
      this.userMenuOpen.set(false);
      this.roomSubmenuOpen.set(false);
    });
  }

  closeRoomsMenu(event: Event): void {
    event.preventDefault(); event.stopPropagation();
    (event.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('.rooms-toggle')?.focus();
    this.roomSubmenuOpen.set(false);
  }
  closeRoomsOnFocusOut(event: FocusEvent): void {
    const container = event.currentTarget as HTMLElement;
    if (!event.relatedTarget || !container.contains(event.relatedTarget as Node)) this.roomSubmenuOpen.set(false);
  }
  closeNavigation(): void { this.roomSubmenuOpen.set(false); this.menuOpen.set(false); }
  roomsRouteActive(): boolean { return this.router.url.startsWith('/admin/rooms'); }

  private deepestTitle(route: import('@angular/router').ActivatedRouteSnapshot): string {
    let current = route;
    while (current.firstChild) current = current.firstChild;
    return current.title ?? 'AIAC Events';
  }
}
