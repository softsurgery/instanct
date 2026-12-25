import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Roles & Permissions', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/role/list' },
    { method: 'GET', path: '/role/all' },
    { method: 'POST', path: '/role', body: {} },
    { method: 'PUT', path: '/role/1', body: {} },
    { method: 'DELETE', path: '/role/1' },
    { method: 'GET', path: '/permission/list' },
    { method: 'GET', path: '/permission/all' },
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
