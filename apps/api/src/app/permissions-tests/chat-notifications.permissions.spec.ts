import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Chat & Notifications', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/current-conversation/list' },
    { method: 'GET', path: '/conversation/list' },
    { method: 'GET', path: '/message/1/list' },
    { method: 'GET', path: '/notification/list' },
  ])('allows BasicRoles.User on $method $path', async ({ method, path }) => {
    expect((await ctx.call(method, path)).status).toBe(401);
    expect([401, 403]).not.toContain(
      (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
    );
  });
});
