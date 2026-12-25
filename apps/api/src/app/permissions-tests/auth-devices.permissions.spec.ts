import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Auth & User Devices (Abstractions)', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'POST', path: '/auth/sign-in', body: {} },
    { method: 'POST', path: '/auth/oauth', body: {} },
    { method: 'POST', path: '/auth/refresh-token', body: {} },
    { method: 'POST', path: '/auth/forgot-password', body: {} },
    { method: 'POST', path: '/auth/check-reset-token', body: {} },
    { method: 'POST', path: '/client-auth/sign-in', body: {} },
    { method: 'POST', path: '/client-auth/sign-up', body: {} },
    { method: 'POST', path: '/client-auth/oauth', body: {} },
    { method: 'POST', path: '/client-auth/oauth/complete', body: {} },
    { method: 'GET', path: '/client-auth/oauth/redirect' },
    { method: 'POST', path: '/client-auth/refresh-token', body: {} },
    { method: 'POST', path: '/client-auth/send-verify-email', body: {} },
    { method: 'GET', path: '/client-auth/verify-email' },
  ])(
    'allows unauthenticated $method $path (@Public)',
    async ({ method, path, body }) => {
      const res = await ctx.call(method, path, undefined, body);
      expect([401, 403]).not.toContain(res.status);
    },
  );

  it.each<RouteCase>([
    { method: 'POST', path: '/client-auth/update-email', body: {} },
    { method: 'POST', path: '/client-auth/update-password', body: {} },
    { method: 'GET', path: '/auth/devices' },
    { method: 'POST', path: '/auth/devices', body: {} },
    { method: 'DELETE', path: '/auth/devices' },
    { method: 'GET', path: '/auth/devices/history' },
    { method: 'GET', path: '/auth/devices/history/dev-1' },
  ])(
    'allows BasicRoles.User on own $method $path',
    async ({ method, path, body }) => {
      expect((await ctx.call(method, path, undefined, body)).status).toBe(401);
      expect([401, 403]).not.toContain(
        (await ctx.call(method, path, await ctx.tokenFor('user-1'), body))
          .status,
      );
    },
  );

  it('enforces owner-only access on UserDevice & UserDeviceHistory', async () => {
    const ownerToken = await ctx.tokenFor('user-1');
    const otherToken = await ctx.tokenFor('user-2');
    const adminToken = await ctx.tokenFor('admin-full');

    expect(
      (await ctx.call('GET', '/auth/devices?userId=user-1', otherToken)).status,
    ).toBe(403);
    expect(
      (await ctx.call('GET', '/auth/devices/dev-1', otherToken)).status,
    ).toBe(403);
    expect(
      (await ctx.call('PATCH', '/auth/devices/dev-1', otherToken, {})).status,
    ).toBe(403);
    expect(
      (await ctx.call('POST', '/auth/devices/dev-1/trust', otherToken)).status,
    ).toBe(403);
    expect(
      (await ctx.call('POST', '/auth/devices/dev-1/untrust', otherToken))
        .status,
    ).toBe(403);
    expect(
      (await ctx.call('DELETE', '/auth/devices/dev-1', otherToken)).status,
    ).toBe(403);
    expect(
      (await ctx.call('GET', '/auth/devices/history?userId=user-1', otherToken))
        .status,
    ).toBe(403);
    expect(
      (
        await ctx.call(
          'GET',
          '/auth/devices/history/dev-1?userId=user-1',
          otherToken,
        )
      ).status,
    ).toBe(403);

    expect(
      (await ctx.call('GET', '/auth/devices/dev-1', ownerToken)).status,
    ).not.toBe(403);
    expect(
      (await ctx.call('GET', '/auth/devices/dev-1', adminToken)).status,
    ).not.toBe(403);
    expect(
      (
        await ctx.call(
          'GET',
          '/auth/devices/history/dev-1?userId=user-1',
          ownerToken,
        )
      ).status,
    ).not.toBe(403);
    expect(
      (
        await ctx.call(
          'GET',
          '/auth/devices/history/dev-1?userId=user-1',
          adminToken,
        )
      ).status,
    ).not.toBe(403);
  });
});
