import { routes } from './app.routes';

describe('application routes', () => {
  it('keeps the wildcard last and redirects it to the guarded landing route', () => {
    const wildcard = routes.at(-1);
    expect(wildcard?.path).toBe('**');
    expect(wildcard?.redirectTo).toBe('');
  });

  it('uses full matching for the empty route', () => {
    const empty = routes.find((route) => route.path === '');
    expect(empty?.pathMatch).toBe('full');
    expect(empty?.canActivate?.length).toBeGreaterThan(0);
  });

  it('exposes Utilisateurs under /admin/users without a students route', () => {
    const admin = routes.find((route) => route.path === 'admin');
    expect(admin?.children?.some((route) => route.path === 'users')).toBe(true);
    expect(admin?.children?.some((route) => route.path === 'students')).toBe(false);
  });
});
