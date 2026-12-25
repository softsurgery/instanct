import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Users (User, CurrentUser, Follow, Experience, Education, Bookmark, Block)', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/user/email/test@example.com' },
    { method: 'GET', path: '/user/username/testuser' },
  ])(
    'allows unauthenticated $method $path (@Public)',
    async ({ method, path }) => {
      const res = await ctx.call(method, path);
      expect([401, 403]).not.toContain(res.status);
    },
  );

  it.each<RouteCase>([
    { method: 'GET', path: '/user/list' },
    { method: 'GET', path: '/user/all' },
    { method: 'POST', path: '/user', body: {} },
    { method: 'PUT', path: '/user/user-1', body: {} },
    { method: 'PUT', path: '/user/activate/user-1' },
    { method: 'PUT', path: '/user/deactivate/user-1' },
    { method: 'DELETE', path: '/user/destroy/user-1' },
    { method: 'DELETE', path: '/user/user-1' },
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

  it.each<RouteCase>([
    { method: 'GET', path: '/current-user' },
    { method: 'GET', path: '/current-user/bookmarks/list' },
    { method: 'POST', path: '/follow/user-2/follow' },
    { method: 'GET', path: '/experience/user/user-2' },
    { method: 'GET', path: '/education/user/user-2' },
    { method: 'GET', path: '/user-bookmark/user-2' },
    { method: 'POST', path: '/user-block/user-2' },
  ])('allows BasicRoles.User on $method $path', async ({ method, path }) => {
    expect((await ctx.call(method, path)).status).toBe(401);
    expect([401, 403]).not.toContain(
      (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
    );
  });

  it('enforces owner-only mutations on Experience and Education', async () => {
    const ownerToken = await ctx.tokenFor('user-1');
    const otherToken = await ctx.tokenFor('user-2');

    expect(
      (await ctx.call('POST', '/experience/user/user-1', ownerToken, {}))
        .status,
    ).not.toBe(403);
    expect(
      (await ctx.call('POST', '/experience/user/user-1', otherToken, {}))
        .status,
    ).toBe(403);
    expect(
      (await ctx.call('PUT', '/experience/1', otherToken, {})).status,
    ).toBe(403);
    expect((await ctx.call('DELETE', '/experience/1', otherToken)).status).toBe(
      403,
    );

    expect(
      (await ctx.call('POST', '/education/user/user-1', ownerToken, {})).status,
    ).not.toBe(403);
    expect(
      (await ctx.call('POST', '/education/user/user-1', otherToken, {})).status,
    ).toBe(403);
    expect((await ctx.call('PUT', '/education/1', otherToken, {})).status).toBe(
      403,
    );
    expect((await ctx.call('DELETE', '/education/1', otherToken)).status).toBe(
      403,
    );
  });
});
