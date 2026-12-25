import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: System Reports (Bug, BugInterestedUser, Feedback)', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/bug/list' },
    { method: 'GET', path: '/bug-interested-user/list' },
    { method: 'GET', path: '/feedback/list' },
  ])('allows BasicRoles.User on $method $path', async ({ method, path }) => {
    expect((await ctx.call(method, path)).status).toBe(401);
    expect([401, 403]).not.toContain(
      (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
    );
  });

  it('restricts PATCH /bug/:id/status to Admin + UPDATE_BUG', async () => {
    const body = { status: 'OPEN' };
    expect(
      (await ctx.call('PATCH', '/bug/1/status', undefined, body)).status,
    ).toBe(401);
    expect(
      (
        await ctx.call(
          'PATCH',
          '/bug/1/status',
          await ctx.tokenFor('user-1'),
          body,
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await ctx.call(
          'PATCH',
          '/bug/1/status',
          await ctx.tokenFor('admin-no-perms'),
          body,
        )
      ).status,
    ).toBe(403);
    expect([401, 403]).not.toContain(
      (
        await ctx.call(
          'PATCH',
          '/bug/1/status',
          await ctx.tokenFor('admin-full'),
          body,
        )
      ).status,
    );
  });
});
