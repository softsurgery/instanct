# Permissions & Role-Based Access Control (RBAC) Strategy

This document describes the authentication and authorization strategy implemented in `@softsurgery/nsa-auth` and `@softsurgery/nsa-um`, who should use each feature, and how to apply it safely in controllers.

---

## Architecture Overview

`AuthModule` (`@softsurgery/nsa-auth/auth.module`) registers two global `APP_GUARD`s in order:

1. **`AuthGuard`** ([auth.guard.ts](file:///home/ubuntu/instanct/packages/softsurgery-abstractions/nsa-auth/src/guards/auth.guard.ts))
   - Skips non-HTTP contexts and routes marked with `@Public()`.
   - Extracts and verifies the `Bearer` JWT from `Authorization`.
   - Validates that the token payload is an object with a non-empty `sub` string, then attaches it to `request.user`.
2. **`PermissionsGuard`** ([permissions.guard.ts](file:///home/ubuntu/instanct/packages/softsurgery-abstractions/nsa-auth/src/guards/permissions.guard.ts))
   - Skips non-HTTP contexts and routes marked with `@Public()`.
   - If neither roles nor permissions are required on the handler or controller, allows the request without querying the database.
   - Loads the user from `USER_REPOSITORY` (caching `request.userEntity` for the request lifecycle), verifies the account is **not soft-deleted** (`deletedAt`) and **is active** (`isActive !== false`, unless `@AllowInactive()` is set).
   - Evaluates `@AllowSelf()`, `@Roles()`, `@Permissions()`, `@AnyPermissions()`, and `@Authorize()` policies, failing closed with `401 Unauthorized` or `403 Forbidden` (`Access denied`).

---

## Enums (Roles & Permissions)

Always prefer the shared enums instead of raw strings where `@softsurgery/nsa-um` is available:

- **Roles (`BasicRoles`)** — [basic-roles.enum.ts](file:///home/ubuntu/instanct/packages/softsurgery-abstractions/nsa-um/src/enums/basic-roles.enum.ts)
  - `BasicRoles.Admin` (`'Admin'`)
  - `BasicRoles.User` (`'User'`)
- **Permissions (`BasicPermissions`)** — [basic-permissions.enum.ts](file:///home/ubuntu/instanct/apps/api/src/app/enums/basic-permissions.enum.ts) (bound into `@softsurgery/nsa-um`'s [basic-permissions.registry.ts](file:///home/ubuntu/instanct/packages/softsurgery-abstractions/nsa-um/src/enums/basic-permissions.registry.ts) via [bind-app-values.ts](file:///home/ubuntu/instanct/apps/api/src/bind-app-values.ts))
  Each entity has `CREATE_*`, `READ_*`, `UPDATE_*`, `DELETE_*` permissions (seeded by [permissions.seeder.ts](file:///home/ubuntu/instanct/apps/api/src/seeders/permissions.seeder.ts) from [permissions.data.ts](file:///home/ubuntu/instanct/apps/api/src/seeders/data/permissions.data.ts)):
  - Core RBAC & Users: `PERMISSION`, `ROLE`, `USER` (plus `DESTROY_USER`, `ACTIVATE_USER`, `DEACTIVATE_USER`)
  - System Reports & Devices: `BUG`, `FEEDBACK`, `DEVICES`, `UPLOAD`
  - Admin & App Resources: `LOGGER`, `CONFIGURATION`, `CONTENT`, `REFTYPE`, `REFPARAM`, `TEMPLATE`, `GEOLOCATION`, `EXPERIMENTAL_MAP`, `SESSION`, `REQUEST`, `NOTIFICATION`, `CONVERSATION`, `STORAGEFOLDER`

---

## Available Decorators & Features

All decorators are exported from `@softsurgery/nsa-auth/utils/permissions-strategy` (and `@softsurgery/nsa-auth`) and `@softsurgery/nsa-auth/utils/public-strategy`.

| Decorator | Level | Purpose | Who should use it |
| --- | --- | --- | --- |
| `@Public()` | Class / Method | Bypasses both `AuthGuard` and `PermissionsGuard`. | Public endpoints (health checks, login/signup, public content, public media). |
| `@Roles(...roles)` | Class / Method | Requires the user's role (`roleId`, `role.id`, or `role.label`) to match **at least one** listed role. | Any authenticated controller/route restricted to specific roles (e.g. `BasicRoles.Admin` or `[BasicRoles.Admin, BasicRoles.User]`). |
| `@Permissions(...perms)` | Class / Method | Requires the user's role to include **all** listed permissions. | Admin/back-office CRUD endpoints where granular permission control is needed. |
| `@AnyPermissions(...perms)` | Class / Method | Requires the user's role to include **at least one** listed permission. | Endpoints accessible by any of several distinct permissions (e.g., view or manage). |
| `@RequirePermissionsMode('all' \| 'any')` | Class / Method | Overrides how `@Permissions()` evaluates multiple permissions. | Controllers with `@Permissions()` on the class that need `'any'` on a specific handler. |
| `@AllowSelf(options?)` | Class / Method | Allows access if `request[source][param] === request.user.sub` (default `params.id`), bypassing role/permission checks while still requiring an active, non-deleted account. | User-scoped routes (e.g., `GET /users/:id`, `PUT /users/:id`) shared between regular users (own resource) and admins. |
| `@AllowInactive()` | Class / Method | Skips the `user.isActive` check (soft-deleted users are still rejected). | Account reactivation / onboarding endpoints that inactive users must still reach. |
| `@Authorize(policy)` | Class / Method | Declarative policy supporting `roles`, `permissions`, `permissionsMode`, `matchStrategy` (`'all'` = roles AND permissions, `'any'` = roles OR permissions), `allowSelf`, and `allowInactive`. | Complex endpoints needing `role OR permission` logic or combined policies in one decorator. |

---

## How to Use

### 1. Standard Authenticated App Controller (Admin & User)
```ts
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';

@Roles(BasicRoles.Admin, BasicRoles.User)
@Controller({ version: '1', path: '/follow' })
export class FollowController {
  // Accessible to any active Admin or User
}
```

### 2. Admin Controller with Granular Permissions
```ts
import { Permissions, Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { Public } from '@softsurgery/nsa-auth/utils/public-strategy';
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';

@Roles(BasicRoles.Admin)
@Controller({ version: '1', path: '/user' })
export class UserController {
  @Public()
  @Get('username/:username')
  findOneByUsername() {}

  @Get('list')
  @Permissions(BasicPermissions.READ_USER)
  findAllPaginated() {}

  @Delete(':id')
  @Permissions(BasicPermissions.DELETE_USER)
  delete() {}
}
```
When both `@Roles()` (on class) and `@Permissions()` (on method) are present, **both** must pass.

### 3. Self-Access + Admin Fallback
```ts
@Roles(BasicRoles.Admin)
@AllowSelf({ param: 'id', source: 'params' })
@Get(':id')
findUser(@Param('id') id: string) {}
```
Active users can fetch their own `:id`; Admins can fetch any `:id`.

### 4. Role OR Permission (`@Authorize`)
```ts
@Authorize({
  roles: [BasicRoles.Admin],
  permissions: [BasicPermissions.READ_BUG],
  matchStrategy: 'any',
})
@Get('bugs')
listBugs() {}
```
Passes if the user is an `Admin` **or** has the `READ_BUG` permission.

---

## Security Guidelines

1. **Always decorate new controllers**: Even though `AuthGuard` blocks unauthenticated requests, explicitly add `@Roles(...)` or `@Permissions(...)` so role boundaries are enforced by `PermissionsGuard`.
2. **Keep `User` role permissions minimal**: In `roles.seeder.ts`, `BasicRoles.User` intentionally has no admin permissions. Do not put `@Permissions(...)` on regular user endpoints unless those permissions are seeded for `BasicRoles.User`.
3. **Never trust client-supplied `userId` without `@AllowSelf()` or ownership checks**: When a route operates on the current user, prefer `req.user.sub` (e.g., `CurrentUserController`), `@AllowSelf()`, or `assertOwnerOrAdmin(req, ownerIds)` from `@softsurgery/nsa-auth/utils/ownership` (used in `RequestController`, `RequestWorkflowController`, `ExperienceController`, `EducationController`, `UserDeviceController`, and `UserDeviceHistoryController`) rather than trusting body/query/param IDs.
4. **Do not expose internal role/permission names in responses**: `PermissionsGuard` intentionally returns generic `403 Forbidden` (`Access denied` / `Account is inactive`) messages.
