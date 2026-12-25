import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Storage, Logger & Experimental Geolocation', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/storage/resource/sample-slug' },
    { method: 'GET', path: '/media-storage/resource/sample-slug' },
  ])(
    'allows unauthenticated $method $path (@Public)',
    async ({ method, path }) => {
      const res = await ctx.call(method, path);
      expect([401, 403]).not.toContain(res.status);
    },
  );

  it.each<RouteCase>([
    { method: 'GET', path: '/storage/list' },
    { method: 'GET', path: '/storage/all' },
    { method: 'GET', path: '/storage-folder/tree' },
  ])('allows BasicRoles.User on $method $path', async ({ method, path }) => {
    expect((await ctx.call(method, path)).status).toBe(401);
    expect([401, 403]).not.toContain(
      (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
    );
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/logger/list' },
    { method: 'GET', path: '/experimental-geolocation' },
    { method: 'PUT', path: '/experimental-geolocation/flags', body: {} },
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
