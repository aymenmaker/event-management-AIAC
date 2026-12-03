import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  PageResponse,
  REQUESTER_TYPE_OPTIONS,
  User,
  userRoleLabel,
} from '../../../core/models/api.models';
import { AdminUserService } from '../../../core/services/domain.services';
import { ToastService } from '../../../core/services/toast.service';
import { AdminUsersComponent } from './admin-users.component';

const users: User[] = [
  {
    id: 1,
    firstName: 'Nadia',
    lastName: 'Bennani',
    fullName: 'Nadia Bennani',
    email: 'nadia@aiac.ma',
    role: 'MEMBER',
    requesterType: 'PROFESSEUR',
    enabled: true,
  },
  {
    id: 2,
    firstName: 'Taha',
    lastName: 'Bellar',
    fullName: 'Taha Bellar',
    email: 'taha@aiac.ma',
    role: 'MEMBER',
    requesterType: 'DIRECTEUR',
    enabled: true,
  },
  {
    id: 3,
    firstName: 'Youssef',
    lastName: 'Alami',
    fullName: 'Youssef Alami',
    email: 'youssef@aiac.ma',
    role: 'ADMIN',
    requesterType: null,
    enabled: true,
  },
  {
    id: 4,
    firstName: 'Ahmed',
    lastName: 'Alaoui',
    fullName: 'Ahmed Alaoui',
    email: 'ahmed@aiac.ma',
    role: 'MEMBER',
    requesterType: 'ETUDIANT',
    enabled: true,
  },
  {
    id: 5,
    firstName: 'Sara',
    lastName: 'Bennani',
    fullName: 'Sara Bennani',
    email: 'sara@aiac.ma',
    role: 'MEMBER',
    requesterType: 'PERSONNEL_ADMINISTRATIF',
    enabled: true,
  },
  {
    id: 6,
    firstName: 'Imane',
    lastName: 'Alami',
    fullName: 'Imane Alami',
    email: 'imane@aiac.ma',
    role: 'MEMBER',
    requesterType: 'RESPONSABLE_DEPARTEMENT',
    enabled: true,
  },
  {
    id: 7,
    firstName: 'Omar',
    lastName: 'Idrissi',
    fullName: 'Omar Idrissi',
    email: 'omar@aiac.ma',
    role: 'MEMBER',
    requesterType: 'RESPONSABLE_FILIERE',
    enabled: true,
  },
];

describe('AdminUsersComponent', () => {
  it('shows user functions, CRUD actions and pagination without technical role labels', () => {
    const response: PageResponse<User> = {
      content: users,
      page: 0,
      size: 10,
      totalElements: 57,
      totalPages: 6,
      first: true,
      last: false,
    };
    TestBed.configureTestingModule({
      imports: [AdminUsersComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminUserService,
          useValue: {
            list: () => of(response),
            create: vi.fn(),
            update: vi.fn(),
            changeStatus: vi.fn(),
          },
        },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminUsersComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Gestion des utilisateurs');
    expect(text).toContain('Ajouter un utilisateur');
    expect(text).toContain('Nadia Bennani');
    expect(text).toContain('Professeur');
    expect(text).toContain('Directeur');
    expect(text).toContain('Administrateur');
    expect(text).toContain('Étudiant');
    expect(text).toContain('Personnel administratif');
    expect(text).toContain('Responsable de département');
    expect(text).toContain('Responsable de filière');
    expect(text).toContain('1–10 sur 57 utilisateurs');
    expect(text).not.toContain('MEMBER');
    expect(text).not.toContain('Demandeur');
  });

  it('centralizes readable profile labels', () => {
    expect(userRoleLabel(users[0])).toBe('Professeur');
    expect(userRoleLabel(users[1])).toBe('Directeur');
    expect(userRoleLabel(users[2])).toBe('Administrateur');
    expect(userRoleLabel(users[3])).toBe('Étudiant');
    expect(userRoleLabel(users[4])).toBe('Personnel administratif');
    expect(userRoleLabel(users[5])).toBe('Responsable de département');
    expect(userRoleLabel(users[6])).toBe('Responsable de filière');
  });

  it('creates every business function as a member payload and exposes all filter options', () => {
    const response: PageResponse<User> = {
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    };
    const create = vi.fn().mockImplementation((request) => of({ ...users[3], ...request }));
    TestBed.configureTestingModule({
      imports: [AdminUsersComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminUserService,
          useValue: { list: () => of(response), create, update: vi.fn(), changeStatus: vi.fn() },
        },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdminUsersComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    for (const option of REQUESTER_TYPE_OPTIONS) {
      component.openCreate();
      component.form.patchValue({
        firstName: 'Compte',
        lastName: option.value,
        email: `${option.value.toLowerCase()}@aiac.test`,
        requesterType: option.value,
        password: 'Temporary123!',
        passwordConfirmation: 'Temporary123!',
        enabled: true,
      });
      component.save();
    }

    expect(create).toHaveBeenCalledTimes(REQUESTER_TYPE_OPTIONS.length);
    for (const option of REQUESTER_TYPE_OPTIONS) {
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ requesterType: option.value }));
      expect(fixture.nativeElement.textContent).toContain(option.label);
    }
    expect(create.mock.calls.every(([body]) => !('role' in body))).toBe(true);
  });
});
