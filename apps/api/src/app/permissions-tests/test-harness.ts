jest.mock('expo-server-sdk', () => ({
  Expo: jest.fn().mockImplementation(() => ({
    chunkPushNotifications: jest.fn(() => []),
    sendPushNotificationsAsync: jest.fn(() => Promise.resolve([])),
  })),
}));

import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import type { FindOneOptions } from 'typeorm';
import { bindBasicPermissions } from '@softsurgery/nsa-um/enums/basic-permissions.registry';
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';

bindBasicPermissions(BasicPermissions);

import { AuthController } from '@softsurgery/nsa-auth/controllers/auth.controller';
import { ClientAuthController } from '@softsurgery/nsa-auth/controllers/client-auth.controller';
import { UserDeviceHistoryController } from '@softsurgery/nsa-auth/controllers/user-device-history.controller';
import { UserDeviceController } from '@softsurgery/nsa-auth/controllers/user-device.controller';
import { AuthGuard } from '@softsurgery/nsa-auth/guards/auth.guard';
import { PermissionsGuard } from '@softsurgery/nsa-auth/guards/permissions.guard';
import { UserConnectionHistoryService } from '@softsurgery/nsa-auth/services/user-connection-history.service';
import { UserDeviceService } from '@softsurgery/nsa-auth/services/user-device.service';
import { ConversationController } from '@softsurgery/nsa-chat/controllers/conversation.controller';
import { MessageController } from '@softsurgery/nsa-chat/controllers/message.controller';
import { CurrentConversationController } from '@softsurgery/nsa-chat/controllers/user-conversation.controller';
import { ConfigurationController } from '@softsurgery/nsa-configurations/controllers/configuration.controller';
import { LandingConfigurationController } from '@softsurgery/nsa-configurations/controllers/landing-configuration.controller';
import { ContentPageController } from '@softsurgery/nsa-content/controllers/content-page.controller';
import { LoggerController } from '@softsurgery/nsa-logger/controller/logger.controller';
import { NotificationController } from '@softsurgery/nsa-notifications/controllers/notification.controller';
import { RefParamController } from '@softsurgery/nsa-reference-types/controllers/ref-param.controller';
import { RefTypeController } from '@softsurgery/nsa-reference-types/controllers/ref-type.controller';
import { MediaStorageController } from '@softsurgery/nsa-storage/controllers/media-storage.controller';
import { StorageFolderController } from '@softsurgery/nsa-storage/controllers/storage-folder.controller';
import { StorageController } from '@softsurgery/nsa-storage/controllers/storage.controller';
import { AppCurrentSessionController } from 'src/modules/sessions/controllers/app-current-session.controller';
import { AppSessionController } from 'src/modules/sessions/controllers/app-session.controller';
import { TemplateController } from '@softsurgery/nsa-templates/controllers/template.controller';
import { PermissionController } from '@softsurgery/nsa-um/controllers/permission.controller';
import { RoleController } from '@softsurgery/nsa-um/controllers/role.controller';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import {
  USER_REPOSITORY,
  type AppUserRecord,
} from '@softsurgery/nsa-um/tokens/user-access';
import { AppController } from 'src/app/app.controller';
import { AppVersionController } from 'src/app/controllers/app-version.controller';
import { ExperimentalGeolocationController } from 'src/modules/geolocation/controllers/experimental-geolocation.controller';
import { RequestWorkflowController } from 'src/modules/requests/controllers/request-workdlow.controller';
import { RequestController } from 'src/modules/requests/controllers/request.controller';
import { RequestWorkflowService } from 'src/modules/requests/services/request-workflow.service';
import { RequestService } from 'src/modules/requests/services/request.service';
import { BugInterestedUserController } from 'src/modules/system-reports/controllers/bug-interested-user.controller';
import { BugController } from 'src/modules/system-reports/controllers/bug.controller';
import { FeedbackController } from 'src/modules/system-reports/controllers/feedback.controller';
import { CurrentUserController } from 'src/modules/users/controllers/current-user.controller';
import { EducationController } from 'src/modules/users/controllers/education.controller';
import { ExperienceController } from 'src/modules/users/controllers/experience.controller';
import { FollowController } from 'src/modules/users/controllers/follow.controller';
import { UserBlockController } from 'src/modules/users/controllers/user-block.controller';
import { UserBookmarkController } from 'src/modules/users/controllers/user-bookmark.controller';
import { UserController } from 'src/modules/users/controllers/user.controller';
import { EducationService } from 'src/modules/users/services/education.service';
import { ExperienceService } from 'src/modules/users/services/experience.service';

const JWT_SECRET = 'test-permissions-secret';

const allPermissions = Object.values(BasicPermissions).map((permissionId) => ({
  permissionId,
}));

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type RequestBody = Record<string, unknown> | unknown[];
export interface RouteCase {
  method: HttpMethod;
  path: string;
  body?: RequestBody;
}

function makeTestUser(data: {
  id: string;
  roleId: string;
  isActive: boolean;
  deletedAt?: Date;
  permissions?: Array<{ permissionId: string }>;
}): AppUserRecord {
  return {
    id: data.id,
    roleId: data.roleId,
    isActive: data.isActive,
    deletedAt: data.deletedAt,
    role: {
      id: data.roleId,
      label: data.roleId,
      permissions: data.permissions ?? [],
    },
  } as unknown as AppUserRecord;
}

export const testUsers: Record<string, AppUserRecord> = {
  'admin-full': makeTestUser({
    id: 'admin-full',
    roleId: BasicRoles.Admin,
    isActive: true,
    permissions: allPermissions,
  }),
  'admin-no-perms': makeTestUser({
    id: 'admin-no-perms',
    roleId: BasicRoles.Admin,
    isActive: true,
  }),
  'user-1': makeTestUser({
    id: 'user-1',
    roleId: BasicRoles.User,
    isActive: true,
  }),
  'user-2': makeTestUser({
    id: 'user-2',
    roleId: BasicRoles.User,
    isActive: true,
  }),
  'user-outsider': makeTestUser({
    id: 'user-outsider',
    roleId: BasicRoles.User,
    isActive: true,
  }),
  'user-inactive': makeTestUser({
    id: 'user-inactive',
    roleId: BasicRoles.User,
    isActive: false,
  }),
  'user-deleted': makeTestUser({
    id: 'user-deleted',
    roleId: BasicRoles.User,
    isActive: true,
    deletedAt: new Date(),
  }),
};

function createFallbackMock() {
  const fn = jest.fn().mockResolvedValue({
    data: [],
    meta: { page: 1, take: 10, itemCount: 0, pageCount: 0 },
  });
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') return undefined;
        if (prop === 'getHealth') {
          return jest.fn().mockResolvedValue({ message: 'ok' });
        }
        if (prop === 'getVersion') {
          return jest.fn().mockResolvedValue({ version: '1.0.0' });
        }
        if (prop === 'getStorageType') {
          return jest.fn().mockResolvedValue({ type: 'local' });
        }
        if (prop === 'findAll' || prop === 'getTree') {
          return jest.fn().mockResolvedValue([]);
        }
        if (
          prop === 'findAllPaginated' ||
          prop === 'findIncomingRequestsPaginated' ||
          prop === 'findOutgoingRequestsPaginated' ||
          prop === 'findPaginatedUserConversations' ||
          prop === 'findPaginatedConversationMessages'
        ) {
          return jest.fn().mockResolvedValue({
            data: [],
            meta: { page: 1, take: 10, itemCount: 0, pageCount: 0 },
          });
        }
        if (prop === 'getIndustries') {
          return jest.fn().mockResolvedValue([]);
        }
        if (prop === 'findBySlug') {
          return jest.fn().mockResolvedValue({ id: '1', slug: 'privacy' });
        }
        return fn;
      },
    },
  );
}

export interface PermissionsTestContext {
  app: INestApplication;
  tokenFor: (sub: string) => Promise<string>;
  call: (
    method: HttpMethod,
    path: string,
    token?: string,
    body?: RequestBody,
  ) => Promise<request.Response>;
}

export async function createPermissionsTestContext(): Promise<PermissionsTestContext> {
  const moduleRef = await Test.createTestingModule({
    imports: [
      JwtModule.register({
        secret: JWT_SECRET,
      }),
    ],
    controllers: [
      AppController,
      AppVersionController,
      UserController,
      RoleController,
      PermissionController,
      LoggerController,
      ExperimentalGeolocationController,
      LandingConfigurationController,
      ConfigurationController,
      ContentPageController,
      RefTypeController,
      RefParamController,
      AuthController,
      ClientAuthController,
      UserDeviceController,
      UserDeviceHistoryController,
      StorageController,
      StorageFolderController,
      MediaStorageController,
      CurrentUserController,
      FollowController,
      ExperienceController,
      EducationController,
      UserBookmarkController,
      UserBlockController,
      BugController,
      BugInterestedUserController,
      FeedbackController,
      CurrentConversationController,
      ConversationController,
      MessageController,
      NotificationController,
      AppSessionController,
      AppCurrentSessionController,
      TemplateController,
      RequestController,
      RequestWorkflowController,
    ],
    providers: [
      {
        provide: ConfigService,
        useValue: {
          get: (key: string) =>
            key === 'app.jwt.secret' ? JWT_SECRET : undefined,
        },
      },
      {
        provide: USER_REPOSITORY,
        useValue: {
          findOne: jest.fn((options: FindOneOptions<AppUserRecord>) => {
            const where = options?.where;
            const id =
              where && !Array.isArray(where) && typeof where.id === 'string'
                ? where.id
                : undefined;
            return Promise.resolve(id ? (testUsers[id] ?? null) : null);
          }),
        },
      },
      {
        provide: ExperienceService,
        useValue: {
          findByUser: jest.fn().mockResolvedValue([]),
          addExperience: jest.fn().mockResolvedValue({ id: 1, title: 'Eng' }),
          findOneById: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'Eng' }),
          updateExperience: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'Eng' }),
          deleteExperience: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'Eng' }),
        },
      },
      {
        provide: EducationService,
        useValue: {
          findByUser: jest.fn().mockResolvedValue([]),
          addEducation: jest.fn().mockResolvedValue({ id: 1, title: 'BS' }),
          findOneById: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'BS' }),
          updateEducation: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'BS' }),
          deleteEducation: jest
            .fn()
            .mockResolvedValue({ id: 1, userId: 'user-1', title: 'BS' }),
        },
      },
      {
        provide: UserDeviceService,
        useValue: {
          findByUser: jest.fn().mockResolvedValue([]),
          findOneById: jest
            .fn()
            .mockResolvedValue({ id: 'dev-1', userId: 'user-1' }),
          save: jest.fn().mockResolvedValue({ id: 'dev-1', userId: 'user-1' }),
          update: jest
            .fn()
            .mockResolvedValue({ id: 'dev-1', userId: 'user-1' }),
          trustDevice: jest
            .fn()
            .mockResolvedValue({ id: 'dev-1', userId: 'user-1' }),
          untrustDevice: jest
            .fn()
            .mockResolvedValue({ id: 'dev-1', userId: 'user-1' }),
          revokeAll: jest.fn().mockResolvedValue(undefined),
          delete: jest.fn().mockResolvedValue(undefined),
        },
      },
      {
        provide: UserConnectionHistoryService,
        useValue: {
          findHistory: jest.fn().mockResolvedValue([]),
        },
      },
      {
        provide: RequestService,
        useValue: {
          findAllPaginated: jest.fn().mockResolvedValue({
            data: [],
            meta: { page: 1, take: 10, itemCount: 0, pageCount: 0 },
          }),
          findAll: jest.fn().mockResolvedValue([]),
          findIncomingRequestsPaginated: jest.fn().mockResolvedValue({
            data: [],
            meta: { page: 1, take: 10, itemCount: 0, pageCount: 0 },
          }),
          findOutgoingRequestsPaginated: jest.fn().mockResolvedValue({
            data: [],
            meta: { page: 1, take: 10, itemCount: 0, pageCount: 0 },
          }),
          findOneById: jest.fn().mockResolvedValue({
            id: 1,
            session: { userId: 'user-1', user: { id: 'user-1' } },
            receivers: [{ id: 'user-2' }],
          }),
          sendRequest: jest.fn().mockResolvedValue({ id: 1 }),
          updateRequestDetails: jest.fn().mockResolvedValue({ id: 1 }),
        },
      },
      {
        provide: RequestWorkflowService,
        useValue: {
          findOneById: jest.fn().mockResolvedValue({ id: 1 }),
          next: jest.fn().mockResolvedValue({ id: 1 }),
        },
      },
      {
        provide: APP_GUARD,
        useClass: AuthGuard,
      },
      {
        provide: APP_GUARD,
        useClass: PermissionsGuard,
      },
    ],
  })
    .useMocker(() => createFallbackMock())
    .compile();

  const app = moduleRef.createNestApplication();
  await app.init();
  const jwtService = moduleRef.get(JwtService);

  return {
    app,
    tokenFor: (sub: string) =>
      jwtService.signAsync({ sub, email: `${sub}@example.com` }),
    call: (
      method: HttpMethod,
      path: string,
      token?: string,
      body?: RequestBody,
    ) => {
      const server = app.getHttpServer() as Parameters<typeof request>[0];
      const agent = request(server);
      let req: request.Test;
      switch (method) {
        case 'GET':
          req = agent.get(path);
          break;
        case 'POST':
          req = agent.post(path);
          break;
        case 'PUT':
          req = agent.put(path);
          break;
        case 'PATCH':
          req = agent.patch(path);
          break;
        case 'DELETE':
          req = agent.delete(path);
          break;
      }
      if (token) req.set('Authorization', `Bearer ${token}`);
      if (body !== undefined) req.send(body);
      return req;
    },
  };
}
