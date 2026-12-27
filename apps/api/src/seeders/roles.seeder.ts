import { Command } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { RoleRepository } from '@softsurgery/nsa-um/repositories/role.repository';
import { RolePermissionRepository } from '@softsurgery/nsa-um/repositories/role-permission.repository';
import { PermissionRepository } from '@softsurgery/nsa-um/repositories/permission.repository';
import { userRolePermissionsSeed } from './data/permissions.data';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';

@Injectable()
export class RolesSeedCommand {
  constructor(
    private readonly roleRepository: RoleRepository,
    private readonly permissionRepository: PermissionRepository,
    private readonly rolePermissionRepository: RolePermissionRepository,
  ) {}

  @Command({
    command: 'seed:roles',
    describe: 'seed system roles',
  })
  async seed() {
    const start = new Date();
    console.log('🚀 Starting seeding of roles...');
    //=============================================================================================
    const permissions = await this.permissionRepository.findAll();

    await this.roleRepository.saveMany([
      {
        id: BasicRoles.Admin,
        label: BasicRoles.Admin,
        description: 'Administrator role',
      },
      {
        id: BasicRoles.User,
        label: BasicRoles.User,
        description: 'User role',
      },
    ]);

    const existings = await this.rolePermissionRepository.findAll({
      where: { roleId: BasicRoles.Admin },
    });

    await this.rolePermissionRepository.deleteMany(existings.map((e) => e.id));

    await this.rolePermissionRepository.saveMany(
      permissions.map((p) => ({
        roleId: BasicRoles.Admin,
        permissionId: p.id,
      })),
    );

    const existingUserPerms = await this.rolePermissionRepository.findAll({
      where: { roleId: BasicRoles.User },
    });

    await this.rolePermissionRepository.deleteMany(
      existingUserPerms.map((e) => e.id),
    );

    const userPermissionSet = new Set<string>(userRolePermissionsSeed);
    await this.rolePermissionRepository.saveMany(
      permissions
        .filter((p) => userPermissionSet.has(p.id))
        .map((p) => ({
          roleId: BasicRoles.User,
          permissionId: p.id,
        })),
    );

    //=============================================================================================
    const end = new Date();
    console.log(
      `✅ Seeding completed in ${end.getTime() - start.getTime()}ms ⏱️`,
    );
  }
}
