import {
  ExecutionContext,
  ForbiddenException,
  Type,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '@softsurgery/nsa-auth/guards/auth.guard';
import { PermissionsGuard } from '@softsurgery/nsa-auth/guards/permissions.guard';
import {
  assertOwnerOrAdmin,
  isAdminUser,
  isOwnerOrAdmin,
} from '@softsurgery/nsa-auth/utils/ownership';
import {
  AllowInactive,
  AllowSelf,
  AnyPermissions,
  Authorize,
  Permissions,
  Roles,
} from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { Public } from '@softsurgery/nsa-auth/utils/public-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import type {
  AppUserRecord,
  AppUserRepository,
} from '@softsurgery/nsa-um/tokens/user-access';
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';

interface MockRoleInput {
  id: string;
  label: string;
  permissions?: Array<{
    permissionId?: string;
    permission?: { id: string; label: string };
  }>;
}

interface MockUserInput {
  id?: string;
  roleId: string;
  isActive?: boolean;
  deletedAt?: Date;
  role?: MockRoleInput;
}

function makeUser(input: MockUserInput): AppUserRecord {
  return {
    id: input.id ?? 'user-1',
    roleId: input.roleId,
    isActive: input.isActive ?? true,
    deletedAt: input.deletedAt,
    role: input.role,
  } as unknown as AppUserRecord;
}

function createHttpContext(
  cls: Type<unknown>,
  methodName: string,
  request: Record<string, unknown> = {},
): ExecutionContext {
  const proto = cls.prototype as Record<string, unknown>;
  const handler = proto[methodName];
  return {
    getType: () => 'http',
    getHandler: () => handler,
    getClass: () => cls,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('AuthGuard & PermissionsGuard', () => {
  let reflector: Reflector;
  let findOneMock: jest.Mock<Promise<AppUserRecord | null>, [unknown]>;
  let userRepository: AppUserRepository;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    findOneMock = jest.fn<Promise<AppUserRecord | null>, [unknown]>();
    userRepository = {
      findOne: findOneMock,
      findOneById: jest.fn(),
      restore: jest.fn(),
      update: jest.fn(),
    };
    guard = new PermissionsGuard(reflector, userRepository);
  });

  describe('AuthGuard', () => {
    it('rejects JWT payloads without a valid sub', async () => {
      class ProtectedController {
        index() {}
      }

      const jwtService = {
        verifyAsync: jest.fn().mockResolvedValue({ email: 'a@b.com' }),
      } as unknown as JwtService;
      const configService = {
        get: jest.fn().mockReturnValue('secret'),
      } as unknown as ConfigService;

      const authGuard = new AuthGuard(jwtService, reflector, configService);
      const ctx = createHttpContext(ProtectedController, 'index', {
        headers: { authorization: 'Bearer valid.jwt.token' },
      });

      await expect(authGuard.canActivate(ctx)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('PermissionsGuard', () => {
    it('allows non-http contexts without checking metadata', async () => {
      const ctx = {
        getType: () => 'ws',
      } as unknown as ExecutionContext;

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(findOneMock).not.toHaveBeenCalled();
    });

    it('allows routes with no role or permission decorators without querying DB', async () => {
      class OpenController {
        index() {}
      }

      const ctx = createHttpContext(OpenController, 'index', {});

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(findOneMock).not.toHaveBeenCalled();
    });

    it('allows @Public() routes even when class has @Roles()', async () => {
      @Roles(BasicRoles.Admin)
      class MixedController {
        @Public()
        publicRoute() {}
      }

      const ctx = createHttpContext(MixedController, 'publicRoute', {});

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(findOneMock).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when user is missing on protected route', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      const ctx = createHttpContext(AdminController, 'secret', {});

      await expect(guard.canActivate(ctx)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException when user does not exist or is soft-deleted', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      findOneMock.mockResolvedValueOnce(null);
      const ctx1 = createHttpContext(AdminController, 'secret', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });
      await expect(guard.canActivate(ctx1)).rejects.toThrow(
        UnauthorizedException,
      );

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.Admin,
          isActive: true,
          deletedAt: new Date(),
        }),
      );
      const ctx2 = createHttpContext(AdminController, 'secret', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });
      await expect(guard.canActivate(ctx2)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rejects inactive users unless @AllowInactive() is applied', async () => {
      class UsersController {
        @Roles(BasicRoles.User)
        profile() {}

        @Roles(BasicRoles.User)
        @AllowInactive()
        reactivate() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.User,
          isActive: false,
        }),
      );

      const ctx1 = createHttpContext(UsersController, 'profile', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });
      await expect(guard.canActivate(ctx1)).rejects.toThrow(ForbiddenException);

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.User,
          isActive: false,
        }),
      );

      const ctx2 = createHttpContext(UsersController, 'reactivate', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });
      await expect(guard.canActivate(ctx2)).resolves.toBe(true);
    });

    it('allows user when role matches @Roles() (case-insensitive)', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin, 'Moderator')
        secret() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: 'admin',
          isActive: true,
          role: { id: 'admin', label: BasicRoles.Admin },
        }),
      );

      const ctx = createHttpContext(AdminController, 'secret', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(findOneMock).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        relations: ['role'],
      });
    });

    it('throws ForbiddenException when user role does not match @Roles()', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.User,
          isActive: true,
          role: { id: BasicRoles.User, label: BasicRoles.User },
        }),
      );

      const ctx = createHttpContext(AdminController, 'secret', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    });

    it('requires all permissions by default with @Permissions()', async () => {
      class UsersController {
        @Permissions(BasicPermissions.READ_USER, BasicPermissions.UPDATE_USER)
        update() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: 'Editor',
          isActive: true,
          role: {
            id: 'Editor',
            label: 'Editor',
            permissions: [{ permissionId: BasicPermissions.READ_USER }],
          },
        }),
      );

      const ctx = createHttpContext(UsersController, 'update', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: 'Editor',
          isActive: true,
          role: {
            id: 'Editor',
            label: 'Editor',
            permissions: [
              { permissionId: BasicPermissions.READ_USER },
              { permissionId: BasicPermissions.UPDATE_USER },
            ],
          },
        }),
      );

      const ctx2 = createHttpContext(UsersController, 'update', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx2)).resolves.toBe(true);
    });

    it('allows any matching permission with @AnyPermissions()', async () => {
      class UsersController {
        @AnyPermissions(
          BasicPermissions.READ_USER,
          BasicPermissions.UPDATE_USER,
        )
        view() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: 'Viewer',
          isActive: true,
          role: {
            id: 'Viewer',
            label: 'Viewer',
            permissions: [
              {
                permission: {
                  id: BasicPermissions.READ_USER,
                  label: BasicPermissions.READ_USER,
                },
              },
            ],
          },
        }),
      );

      const ctx = createHttpContext(UsersController, 'view', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('supports @AllowSelf() for owner access alongside @Roles()', async () => {
      class UsersController {
        @Roles(BasicRoles.Admin)
        @AllowSelf({ param: 'id', source: 'params' })
        findOne() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.User,
          isActive: true,
          role: { id: BasicRoles.User, label: BasicRoles.User },
        }),
      );

      const selfCtx = createHttpContext(UsersController, 'findOne', {
        user: { sub: 'user-1', email: 'a@b.com' },
        params: { id: 'user-1' },
      });
      await expect(guard.canActivate(selfCtx)).resolves.toBe(true);

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.User,
          isActive: true,
          role: { id: BasicRoles.User, label: BasicRoles.User },
        }),
      );

      const otherCtx = createHttpContext(UsersController, 'findOne', {
        user: { sub: 'user-1', email: 'a@b.com' },
        params: { id: 'user-2' },
      });
      await expect(guard.canActivate(otherCtx)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('supports @Authorize() with matchStrategy="any" (role OR permission)', async () => {
      class ReportsController {
        @Authorize({
          roles: [BasicRoles.Admin],
          permissions: [BasicPermissions.READ_BUG],
          matchStrategy: 'any',
        })
        list() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: 'QA',
          isActive: true,
          role: {
            id: 'QA',
            label: 'QA',
            permissions: [{ permissionId: BasicPermissions.READ_BUG }],
          },
        }),
      );

      const ctx = createHttpContext(ReportsController, 'list', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('enforces both class @Roles() and handler @Permissions()', async () => {
      @Roles(BasicRoles.Admin)
      class AdminUsersController {
        @Permissions(BasicPermissions.DELETE_USER)
        remove() {}
      }

      findOneMock.mockResolvedValueOnce(
        makeUser({
          id: 'user-1',
          roleId: BasicRoles.Admin,
          isActive: true,
          role: {
            id: BasicRoles.Admin,
            label: BasicRoles.Admin,
            permissions: [{ permissionId: BasicPermissions.READ_USER }],
          },
        }),
      );

      const ctx = createHttpContext(AdminUsersController, 'remove', {
        user: { sub: 'user-1', email: 'a@b.com' },
      });

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('ownership helpers', () => {
    it('allows owner or admin and rejects other users', () => {
      const userReq = {
        user: { sub: 'user-1' },
        userEntity: makeUser({ roleId: BasicRoles.User }),
      };
      const adminReq = {
        user: { sub: 'admin-1' },
        userEntity: makeUser({ roleId: BasicRoles.Admin }),
      };

      expect(isAdminUser(userReq)).toBe(false);
      expect(isAdminUser(adminReq)).toBe(true);
      expect(isOwnerOrAdmin(userReq, 'user-1')).toBe(true);
      expect(isOwnerOrAdmin(userReq, ['user-2', 'user-1'])).toBe(true);
      expect(isOwnerOrAdmin(userReq, 'user-2')).toBe(false);
      expect(isOwnerOrAdmin(adminReq, 'user-2')).toBe(true);

      expect(() => assertOwnerOrAdmin(userReq, 'user-1')).not.toThrow();
      expect(() => assertOwnerOrAdmin(adminReq, 'user-2')).not.toThrow();
      expect(() => assertOwnerOrAdmin(userReq, 'user-2')).toThrow(
        ForbiddenException,
      );
    });
  });
});
