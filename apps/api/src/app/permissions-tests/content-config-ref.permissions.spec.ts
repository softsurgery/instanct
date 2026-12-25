import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Content, Configurations & Reference Types', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/ref-type/list' },
    { method: 'GET', path: '/ref-type/all' },
    { method: 'GET', path: '/content-pages/list' },
    { method: 'GET', path: '/content-pages/all' },
    { method: 'GET', path: '/content-pages/slug/privacy' },
    { method: 'GET', path: '/landing-configuration' },
  ])(
    'allows unauthenticated $method $path (@Public)',
    async ({ method, path }) => {
      const res = await ctx.call(method, path);
      expect([401, 403]).not.toContain(res.status);
    },
  );

  it.each<RouteCase>([
    { method: 'GET', path: '/ref-param/list' },
    { method: 'GET', path: '/ref-type/1' },
    { method: 'GET', path: '/configuration/all' },
  ])('allows BasicRoles.User on $method $path', async ({ method, path }) => {
    expect((await ctx.call(method, path)).status).toBe(401);
    expect([401, 403]).not.toContain(
      (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
    );
  });

  it.each<RouteCase>([
    { method: 'POST', path: '/content-pages', body: {} },
    { method: 'PUT', path: '/content-pages/1', body: {} },
    { method: 'DELETE', path: '/content-pages/1' },
    { method: 'POST', path: '/ref-type', body: {} },
    { method: 'PUT', path: '/ref-type/1', body: {} },
    { method: 'DELETE', path: '/ref-type/1' },
    { method: 'POST', path: '/ref-param', body: {} },
    { method: 'PUT', path: '/ref-param/1', body: {} },
    { method: 'DELETE', path: '/ref-param/1' },
    { method: 'PUT', path: '/configuration', body: [] },
    {
      method: 'POST',
      path: '/configuration/namespace',
      body: { name: 'test' },
    },
    { method: 'DELETE', path: '/configuration/namespace/1' },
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
