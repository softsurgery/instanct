import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: App & Account Status', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/app/health' },
    { method: 'GET', path: '/app/version' },
  ])(
    'allows unauthenticated $method $path (@Public)',
    async ({ method, path }) => {
      const res = await ctx.call(method, path);
      expect([401, 403]).not.toContain(res.status);
    },
  );

  it('protects GET /app/storage for Admin only', async () => {
    expect((await ctx.call('GET', '/app/storage')).status).toBe(401);
    expect(
      (await ctx.call('GET', '/app/storage', await ctx.tokenFor('user-1')))
        .status,
    ).toBe(403);
    expect(
      (await ctx.call('GET', '/app/storage', await ctx.tokenFor('admin-full')))
        .status,
    ).not.toBe(403);
  });

  it('rejects inactive user with 403 and deleted user with 401', async () => {
    expect(
      (
        await ctx.call(
          'GET',
          '/requests/incoming/list',
          await ctx.tokenFor('user-inactive'),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await ctx.call(
          'GET',
          '/requests/incoming/list',
          await ctx.tokenFor('user-deleted'),
        )
      ).status,
    ).toBe(401);
  });
});
