import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import { of } from 'rxjs';
import { lastValueFrom } from 'rxjs';

jest.mock('expo-server-sdk', () => ({
  __esModule: true,
  default: class ExpoMock {
    static isExpoPushToken(token: string) {
      return (
        typeof token === 'string' && token.startsWith('ExponentPushToken[')
      );
    }
  },
}));
import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { NotificationInterceptor } from '@softsurgery/nsa-notifications/decorators/notification.interceptor';
import { BatchNotify } from '@softsurgery/nsa-notifications/decorators/notify.decorator';
import { NotificationGateway } from '@softsurgery/nsa-notifications/gateways/notification.gateway';
import { NotificationService } from '@softsurgery/nsa-notifications/services/notification.service';
import { ExpoPushService } from '@softsurgery/nsa-notifications/services/expo-push.service';
import { NotificationType } from 'src/app/enums/notification-type.enum';

const REQUEST_NOTIFICATION_TYPES = [
  NotificationType.REQUEST_RECEIVED,
  NotificationType.REQUEST_ACCEPTED,
  NotificationType.REQUEST_REJECTED,
  NotificationType.REQUEST_CANCELLED,
] as const;

class FakeRequestHandler {
  @BatchNotify(NotificationType.REQUEST_RECEIVED)
  create() {
    return { ok: true };
  }

  @BatchNotify(NotificationType.REQUEST_ACCEPTED)
  @BatchNotify(NotificationType.REQUEST_REJECTED)
  @BatchNotify(NotificationType.REQUEST_CANCELLED)
  next() {
    return { ok: true };
  }
}

function createExecutionContext(
  handler: (...args: unknown[]) => unknown,
  request: Record<string, unknown>,
): ExecutionContext {
  return {
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('Request notification pipeline', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('NotificationType enum parity with V1_19 migration', () => {
    it('matches the MySQL notification.type enum exactly', () => {
      const migrationPath = path.resolve(
        __dirname,
        '../../assets/migrations/V1_19__add_request_cancelled_status_and_notification.sql',
      );
      const sql = fs.readFileSync(migrationPath, 'utf8');
      const match = sql.match(
        /ALTER TABLE `notification`\s+MODIFY COLUMN `type` enum\(([\s\S]*?)\)/,
      );
      expect(match).not.toBeNull();

      const sqlEnumValues = Array.from(match![1].matchAll(/'([^']+)'/g)).map(
        (m) => m[1],
      );
      const tsEnumValues = Object.values(NotificationType);

      expect(sqlEnumValues.sort()).toEqual(tsEnumValues.sort());
    });
  });

  describe('NotificationInterceptor.handleBatchNotifyDecorators', () => {
    const createInterceptor = (notifyUserMock: jest.Mock) => {
      const gateway = {
        notifyUser: notifyUserMock,
      } as unknown as NotificationGateway;
      return new NotificationInterceptor(
        new Reflector(),
        gateway,
        NotificationType,
      );
    };

    it.each(REQUEST_NOTIFICATION_TYPES)(
      'dispatches %s batch notifications with valid userId and payload',
      async (type) => {
        const notifyUser = jest.fn().mockResolvedValue({ id: 1 });
        const interceptor = createInterceptor(notifyUser);
        const handlerInstance = new FakeRequestHandler();
        const handler =
          type === NotificationType.REQUEST_RECEIVED
            ? handlerInstance.create
            : handlerInstance.next;

        const payload = {
          requestId: 42,
          senderId: 'sender-1',
          senderIdentification: 'Alice Smith',
          responderId: 'responder-1',
          responderIdentification: 'Bob Jones',
          isIncoming: type === NotificationType.REQUEST_RECEIVED,
        };

        const req = {
          headers: {},
          batchNotificationInfo: [
            {
              type,
              entries: [
                { userId: 'user-a', payload },
                { userId: 'user-b', payload },
              ],
            },
          ],
        };

        const next: CallHandler = { handle: () => of({ ok: true }) };
        await lastValueFrom(
          interceptor.intercept(createExecutionContext(handler, req), next),
        );

        expect(notifyUser).toHaveBeenCalledTimes(2);
        expect(notifyUser).toHaveBeenCalledWith('user-a', type, payload);
        expect(notifyUser).toHaveBeenCalledWith('user-b', type, payload);
      },
    );

    it('skips entries missing userId and logs a warning', async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);
      const notifyUser = jest.fn().mockResolvedValue({ id: 1 });
      const interceptor = createInterceptor(notifyUser);
      const handlerInstance = new FakeRequestHandler();

      const req = {
        headers: {},
        batchNotificationInfo: [
          {
            type: NotificationType.REQUEST_RECEIVED,
            entries: [
              { userId: '', payload: { requestId: 1 } },
              { userId: 'valid-user', payload: { requestId: 1 } },
            ],
          },
        ],
      };

      const next: CallHandler = { handle: () => of({ ok: true }) };
      await lastValueFrom(
        interceptor.intercept(
          createExecutionContext(handlerInstance.create, req),
          next,
        ),
      );

      expect(notifyUser).toHaveBeenCalledTimes(1);
      expect(notifyUser).toHaveBeenCalledWith(
        'valid-user',
        NotificationType.REQUEST_RECEIVED,
        { requestId: 1 },
      );
      expect(warnSpy).toHaveBeenCalled();
    });

    it('catches and logs notifyUser errors instead of leaving unhandled rejections', async () => {
      const errorSpy = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);
      const notifyUser = jest
        .fn()
        .mockRejectedValue(new Error('DB write failed'));
      const interceptor = createInterceptor(notifyUser);
      const handlerInstance = new FakeRequestHandler();

      const req = {
        headers: {},
        batchNotificationInfo: [
          {
            type: NotificationType.REQUEST_CANCELLED,
            entries: [{ userId: 'user-1', payload: { requestId: 99 } }],
          },
        ],
      };

      const next: CallHandler = { handle: () => of({ ok: true }) };
      await lastValueFrom(
        interceptor.intercept(
          createExecutionContext(handlerInstance.next, req),
          next,
        ),
      );

      await new Promise((resolve) => setImmediate(resolve));

      expect(notifyUser).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('REQUEST_CANCELLED'),
        expect.stringContaining('DB write failed'),
      );
    });
  });

  describe('NotificationGateway.notifyUser', () => {
    const createGateway = () => {
      const savedEntity = {
        id: 101,
        userId: 'receiver-1',
        type: NotificationType.REQUEST_RECEIVED,
        payload: {},
      };
      const notificationService = {
        save: jest.fn(async (data) => ({ ...savedEntity, ...data })),
        getUnreadCount: jest.fn().mockResolvedValue(3),
      } as unknown as NotificationService;
      const expoPushService = {
        sendToUser: jest.fn().mockResolvedValue(undefined),
      } as unknown as ExpoPushService;

      const emit = jest.fn();
      const gateway = new NotificationGateway(
        notificationService,
        expoPushService,
      );
      gateway.server = {
        to: jest.fn(() => ({ emit })),
      } as unknown as typeof gateway.server;

      return { gateway, notificationService, expoPushService, emit };
    };

    it.each(REQUEST_NOTIFICATION_TYPES)(
      'persists, emits live + unread count, and always sends push with badge for %s',
      async (type) => {
        const { gateway, notificationService, expoPushService, emit } =
          createGateway();

        // Simulate an active socket (e.g. web tab or backgrounded mobile socket)
        (
          gateway as unknown as { userSockets: Map<string, Set<string>> }
        ).userSockets.set('receiver-1', new Set(['sock-1']));

        const payload = {
          requestId: 77,
          senderIdentification: 'Alice',
          responderIdentification: 'Bob',
          isIncoming: type === NotificationType.REQUEST_CANCELLED,
        };

        await gateway.notifyUser('receiver-1', type, payload);

        expect(notificationService.save).toHaveBeenCalledWith({
          payload,
          type,
          userId: 'receiver-1',
        });
        expect(notificationService.getUnreadCount).toHaveBeenCalledWith(
          'receiver-1',
        );
        expect(emit).toHaveBeenCalledWith(
          'notification',
          expect.objectContaining({ type, userId: 'receiver-1' }),
        );
        expect(emit).toHaveBeenCalledWith('notifications-unread-count', {
          count: 3,
        });
        expect(expoPushService.sendToUser).toHaveBeenCalledWith(
          'receiver-1',
          expect.objectContaining({
            badge: 3,
            channelId: 'default',
            sound: 'default',
            data: expect.objectContaining({
              type,
              notificationId: '101',
              screen: '/main/request/answer',
              params: JSON.stringify({
                id: '77',
                isIncoming:
                  type === NotificationType.REQUEST_RECEIVED ||
                  type === NotificationType.REQUEST_CANCELLED
                    ? '1'
                    : '0',
              }),
            }),
          }),
        );
      },
    );

    it('still sends push when no sockets are connected', async () => {
      const { gateway, expoPushService, emit } = createGateway();

      await gateway.notifyUser(
        'receiver-1',
        NotificationType.REQUEST_RECEIVED,
        { requestId: 5, senderIdentification: 'Alice' },
      );

      expect(emit).not.toHaveBeenCalled();
      expect(expoPushService.sendToUser).toHaveBeenCalledTimes(1);
      expect(expoPushService.sendToUser).toHaveBeenCalledWith(
        'receiver-1',
        expect.objectContaining({ badge: 3 }),
      );
    });

    it('continues emitting and pushing if getUnreadCount fails', async () => {
      const warnSpy = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);
      const { gateway, notificationService, expoPushService } = createGateway();
      (notificationService.getUnreadCount as jest.Mock).mockRejectedValue(
        new Error('count query failed'),
      );

      await gateway.notifyUser(
        'receiver-1',
        NotificationType.REQUEST_ACCEPTED,
        { requestId: 12, responderIdentification: 'Bob' },
      );

      expect(warnSpy).toHaveBeenCalled();
      expect(expoPushService.sendToUser).toHaveBeenCalledWith(
        'receiver-1',
        expect.objectContaining({
          badge: undefined,
          data: expect.objectContaining({
            type: NotificationType.REQUEST_ACCEPTED,
          }),
        }),
      );
    });
  });
});
