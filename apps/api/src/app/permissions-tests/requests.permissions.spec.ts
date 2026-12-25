import { RequestEvent } from 'src/modules/requests/enums/request-event.enum';
import {
  createPermissionsTestContext,
  PermissionsTestContext,
  RouteCase,
} from './test-harness';

describe('Module: Requests & RequestWorkflow', () => {
  let ctx: PermissionsTestContext;

  beforeAll(async () => {
    ctx = await createPermissionsTestContext();
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  it.each<RouteCase>([
    { method: 'GET', path: '/requests/list' },
    { method: 'GET', path: '/requests/all' },
  ])(
    'restricts global $method $path to Admin + READ_REQUEST',
    async ({ method, path }) => {
      expect((await ctx.call(method, path)).status).toBe(401);
      expect(
        (await ctx.call(method, path, await ctx.tokenFor('user-1'))).status,
      ).toBe(403);
      expect(
        (await ctx.call(method, path, await ctx.tokenFor('admin-no-perms')))
          .status,
      ).toBe(403);
      expect([401, 403]).not.toContain(
        (await ctx.call(method, path, await ctx.tokenFor('admin-full'))).status,
      );
    },
  );

  it.each<RouteCase>([
    { method: 'GET', path: '/requests/incoming/list' },
    { method: 'GET', path: '/requests/outgoing/list' },
    { method: 'POST', path: '/requests', body: { receiverIds: ['user-2'] } },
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

  it('enforces participant ownership on Request & RequestWorkflow routes', async () => {
    const senderToken = await ctx.tokenFor('user-1');
    const receiverToken = await ctx.tokenFor('user-2');
    const outsiderToken = await ctx.tokenFor('user-outsider');

    expect((await ctx.call('GET', '/requests/1', senderToken)).status).not.toBe(
      403,
    );
    expect(
      (await ctx.call('GET', '/requests/1', receiverToken)).status,
    ).not.toBe(403);
    expect((await ctx.call('GET', '/requests/1', outsiderToken)).status).toBe(
      403,
    );

    expect(
      (await ctx.call('GET', '/request-workflow/1', outsiderToken)).status,
    ).toBe(403);
    expect(
      (
        await ctx.call('POST', '/request-workflow/1/next', outsiderToken, {
          event: RequestEvent.Accept,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await ctx.call('POST', '/request-workflow/1/next', receiverToken, {
          event: RequestEvent.Accept,
        })
      ).status,
    ).not.toBe(403);
  });
});
