import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Sessions & Templates (Abstractions)', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/session/list' },
    { method: 'GET', path: '/session/all' },
    { method: 'GET', path: '/session/active-list/user-1' },
    { method: 'GET', path: '/session/active-all/user-1' },
    { method: 'GET', path: '/current-session/list' },
    { method: 'GET', path: '/current-session/all' },
    { method: 'GET', path: '/current-session/active-list' },
    { method: 'GET', path: '/current-session/active-all' },
    { method: 'POST', path: '/current-session/start', body: {} },
    { method: 'PUT', path: '/current-session/update/1', body: {} },
    { method: 'PUT', path: '/current-session/end/1' },
    { method: 'GET', path: '/current-session/1/timeline' },
    { method: 'GET', path: '/templates/list' },
    { method: 'GET', path: '/templates/all' },
    { method: 'GET', path: '/templates/1' },
  ])(
    'allows BasicRoles.User on $method $path',
    async ({ method, path, body }) => {
      expect((await ctx.call(method, path, undefined, body)).status).toBe(401);
      expect([401, 403]).not.toContain(
        (await ctx.call(method, path, await ctx.tokenFor('user-1'), body))
          .status,
      );
    },
  );

  it.each<RouteCase>([
    { method: 'POST', path: '/templates', body: {} },
    { method: 'PUT', path: '/templates/1', body: {} },
    { method: 'DELETE', path: '/templates/1' },
  ])(
    'enforces Admin + permission on $method $path',
    async ({ method, path, body }) => {
      expect((await ctx.call(method, path, undefined, body)).status).toBe(401);
      expect(
        (await ctx.call(method, path, await ctx.tokenFor('user-1'), body))
          .status,
      ).toBe(403);
      expect(
        (
          await ctx.call(
            method,
            path,
            await ctx.tokenFor('admin-no-perms'),
            body,
          )
        ).status,
      ).toBe(403);
      expect([401, 403]).not.toContain(
        (await ctx.call(method, path, await ctx.tokenFor('admin-full'), body))
          .status,
      );
    },
  );
});
