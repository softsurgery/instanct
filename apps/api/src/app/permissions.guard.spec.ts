import {
  ExecutionContext,
  ForbiddenException,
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
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import type { AppUserRepository } from '@softsurgery/nsa-um/tokens/user-access';

function createHttpContext(
  handler: (...args: any[]) => any,
  cls: new (...args: any[]) => any,
  request: Record<string, any> = {},
): ExecutionContext {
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
  let userRepository: jest.Mocked<Pick<AppUserRepository, 'findOne'>>;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    userRepository = {
      findOne: jest.fn(),
    };
    guard = new PermissionsGuard(
      reflector,
      userRepository as unknown as AppUserRepository,
    );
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
      const ctx = createHttpContext(
        ProtectedController.prototype.index,
        ProtectedController,
        { headers: { authorization: 'Bearer valid.jwt.token' } },
      );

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
      expect(userRepository.findOne).not.toHaveBeenCalled();
    });

    it('allows routes with no role or permission decorators without querying DB', async () => {
      class OpenController {
        index() {}
      }

      const ctx = createHttpContext(
        OpenController.prototype.index,
        OpenController,
        {},
      );

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(userRepository.findOne).not.toHaveBeenCalled();
    });

    it('allows @Public() routes even when class has @Roles()', async () => {
      @Roles(BasicRoles.Admin)
      class MixedController {
        @Public()
        publicRoute() {}
      }

      const ctx = createHttpContext(
        MixedController.prototype.publicRoute,
        MixedController,
        {},
      );

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(userRepository.findOne).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when user is missing on protected route', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      const ctx = createHttpContext(
        AdminController.prototype.secret,
        AdminController,
        {},
      );

      await expect(guard.canActivate(ctx)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException when user does not exist or is soft-deleted', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      userRepository.findOne.mockResolvedValueOnce(null);
      const ctx1 = createHttpContext(
        AdminController.prototype.secret,
        AdminController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );
      await expect(guard.canActivate(ctx1)).rejects.toThrow(
        UnauthorizedException,
      );

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.Admin,
        isActive: true,
        deletedAt: new Date(),
      } as any);
      const ctx2 = createHttpContext(
        AdminController.prototype.secret,
        AdminController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );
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

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.User,
        isActive: false,
      } as any);

      const ctx1 = createHttpContext(
        UsersController.prototype.profile,
        UsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );
      await expect(guard.canActivate(ctx1)).rejects.toThrow(ForbiddenException);

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.User,
        isActive: false,
      } as any);

      const ctx2 = createHttpContext(
        UsersController.prototype.reactivate,
        UsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );
      await expect(guard.canActivate(ctx2)).resolves.toBe(true);
    });

    it('allows user when role matches @Roles() (case-insensitive)', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin, 'Moderator')
        secret() {}
      }

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: 'admin',
        isActive: true,
        role: { id: 'admin', label: BasicRoles.Admin },
      } as any);

      const ctx = createHttpContext(
        AdminController.prototype.secret,
        AdminController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        relations: ['role'],
      });
    });

    it('throws ForbiddenException when user role does not match @Roles()', async () => {
      class AdminController {
        @Roles(BasicRoles.Admin)
        secret() {}
      }

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.User,
        isActive: true,
        role: { id: BasicRoles.User, label: BasicRoles.User },
      } as any);

      const ctx = createHttpContext(
        AdminController.prototype.secret,
        AdminController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    });

    it('requires all permissions by default with @Permissions()', async () => {
      class UsersController {
        @Permissions(BasicPermissions.READ_USER, BasicPermissions.UPDATE_USER)
        update() {}
      }

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: 'Editor',
        isActive: true,
        role: {
          id: 'Editor',
          label: 'Editor',
          permissions: [{ permissionId: BasicPermissions.READ_USER }],
        },
      } as any);

      const ctx = createHttpContext(
        UsersController.prototype.update,
        UsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);

      userRepository.findOne.mockResolvedValueOnce({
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
      } as any);

      const ctx2 = createHttpContext(
        UsersController.prototype.update,
        UsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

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

      userRepository.findOne.mockResolvedValueOnce({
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
      } as any);

      const ctx = createHttpContext(
        UsersController.prototype.view,
        UsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('supports @AllowSelf() for owner access alongside @Roles()', async () => {
      class UsersController {
        @Roles(BasicRoles.Admin)
        @AllowSelf({ param: 'id', source: 'params' })
        findOne() {}
      }

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.User,
        isActive: true,
        role: { id: BasicRoles.User, label: BasicRoles.User },
      } as any);

      const selfCtx = createHttpContext(
        UsersController.prototype.findOne,
        UsersController,
        {
          user: { sub: 'user-1', email: 'a@b.com' },
          params: { id: 'user-1' },
        },
      );
      await expect(guard.canActivate(selfCtx)).resolves.toBe(true);

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.User,
        isActive: true,
        role: { id: BasicRoles.User, label: BasicRoles.User },
      } as any);

      const otherCtx = createHttpContext(
        UsersController.prototype.findOne,
        UsersController,
        {
          user: { sub: 'user-1', email: 'a@b.com' },
          params: { id: 'user-2' },
        },
      );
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

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: 'QA',
        isActive: true,
        role: {
          id: 'QA',
          label: 'QA',
          permissions: [{ permissionId: BasicPermissions.READ_BUG }],
        },
      } as any);

      const ctx = createHttpContext(
        ReportsController.prototype.list,
        ReportsController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
    });

    it('enforces both class @Roles() and handler @Permissions()', async () => {
      @Roles(BasicRoles.Admin)
      class AdminUsersController {
        @Permissions(BasicPermissions.DELETE_USER)
        remove() {}
      }

      userRepository.findOne.mockResolvedValueOnce({
        id: 'user-1',
        roleId: BasicRoles.Admin,
        isActive: true,
        role: {
          id: BasicRoles.Admin,
          label: BasicRoles.Admin,
          permissions: [{ permissionId: BasicPermissions.READ_USER }],
        },
      } as any);

      const ctx = createHttpContext(
        AdminUsersController.prototype.remove,
        AdminUsersController,
        { user: { sub: 'user-1', email: 'a@b.com' } },
      );

      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('ownership helpers', () => {
    it('allows owner or admin and rejects other users', () => {
      const userReq = {
        user: { sub: 'user-1', email: 'a@b.com', iat: 0, exp: 0 },
        userEntity: { roleId: BasicRoles.User } as any,
      };
      const adminReq = {
        user: { sub: 'admin-1', email: 'admin@b.com', iat: 0, exp: 0 },
        userEntity: { roleId: BasicRoles.Admin } as any,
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
