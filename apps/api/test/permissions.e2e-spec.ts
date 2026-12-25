jest.mock('expo-server-sdk', () => {
  const MockExpo = jest.fn().mockImplementation(() => ({
    chunkPushNotifications: jest.fn(() => []),
    sendPushNotificationsAsync: jest.fn(() => Promise.resolve([])),
  }));
  (MockExpo as unknown as { isExpoPushToken: jest.Mock }).isExpoPushToken =
    jest.fn(() => true);
  return {
    __esModule: true,
    default: MockExpo,
    Expo: MockExpo,
  };
});

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as bcrypt from 'bcrypt';
import * as mysql from 'mysql2/promise';
import * as supertest from 'supertest';
const request = (target: Parameters<typeof supertest.agent>[0]) =>
  supertest.agent(target);
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { PermissionEntity } from '@softsurgery/nsa-um/entities/permission.entity';
import { RoleEntity } from '@softsurgery/nsa-um/entities/role.entity';
import { RolePermissionEntity } from '@softsurgery/nsa-um/entities/role-permission.entity';
import {
  extraPermissionsSeed,
  permissionActionsSeed,
  permissionEntitiesSeed,
} from '../src/seeders/data/permissions.data';
import { BasicPermissions } from '../src/app/enums/basic-permissions.enum';
import { UserEntity } from '../src/modules/users/entities/user.entity';

function loadEnvFile(envPath: string): Record<string, string> {
  if (!fs.existsSync(envPath)) {
    return {};
  }
  const result: Record<string, string> = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const idx = trimmed.indexOf('=');
    if (idx === -1) {
      continue;
    }
    const key = trimmed.slice(0, idx).trim();
    const rawValue = trimmed.slice(idx + 1).trim();
    result[key] = rawValue.replace(/^['"]|['"]$/g, '');
  }
  return result;
}

describe('Permissions E2E (temporary MySQL database)', () => {
  jest.setTimeout(60000);

  const envFile = loadEnvFile(path.resolve(__dirname, '../.env'));
  const dbHost =
    process.env.DATABASE_HOST || envFile.DATABASE_HOST || 'localhost';
  const dbPort = Number(
    process.env.DATABASE_PORT || envFile.DATABASE_PORT || 3306,
  );
  const dbUser = process.env.DATABASE_USERNAME || envFile.DATABASE_USERNAME;
  const dbPassword =
    process.env.DATABASE_PASSWORD ?? envFile.DATABASE_PASSWORD ?? '';
  const originalDbName =
    process.env.DATABASE_NAME || envFile.DATABASE_NAME || 'instanct';
  const tempDbName = `instanct_e2e_tmp_${Date.now()}`;

  let adminConn: mysql.Connection | undefined;
  let app: INestApplication | undefined;
  let dataSource: DataSource | undefined;

  let adminToken = '';
  let user1Token = '';
  let user2Token = '';
  let user1Id = '';
  let user2Id = '';

  const testPassword = 'E2eTestPassword!123';

  beforeAll(async () => {
    if (
      !tempDbName.startsWith('instanct_e2e_tmp_') ||
      tempDbName === originalDbName
    ) {
      throw new Error('Unsafe temporary database name');
    }

    adminConn = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
    });
    await adminConn.query(
      `CREATE DATABASE \`${tempDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );

    // Point AppModule to the isolated temporary database before importing it
    for (const [k, v] of Object.entries(envFile)) {
      if (process.env[k] === undefined) {
        process.env[k] = v;
      }
    }
    process.env.DATABASE_NAME = tempDbName;
    process.env.DATABASE_SYNCHRONIZE = 'true';
    process.env.HTTP_ENABLE = 'true';
    process.env.NODE_ENV = 'test';

    await import('../src/bind-app-values');
    const { AppModule } = await import('../src/app/app.module');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix('api');
    await app.init();

    const ds = moduleRef.get(DataSource);
    dataSource = ds;

    // Seed permissions & roles
    const permissionRepo = ds.getRepository(PermissionEntity);
    const roleRepo = ds.getRepository(RoleEntity);
    const rolePermRepo = ds.getRepository(RolePermissionEntity);
    const userRepo = ds.getRepository(UserEntity);

    const permissionsToSeed = [
      ...permissionEntitiesSeed.flatMap((entity) =>
        permissionActionsSeed.map((action) => {
          const id = `${action.toUpperCase()}_${entity.toUpperCase()}`;
          return {
            id,
            label: id,
            description: `Can ${action} ${entity}`,
          };
        }),
      ),
      ...extraPermissionsSeed,
    ];
    await permissionRepo.save(permissionsToSeed);

    await roleRepo.save([
      {
        id: BasicRoles.Admin,
        label: BasicRoles.Admin,
        description: 'Admin role',
      },
      {
        id: BasicRoles.User,
        label: BasicRoles.User,
        description: 'User role',
      },
    ]);

    await rolePermRepo.save(
      permissionsToSeed.map((p) => ({
        roleId: BasicRoles.Admin,
        permissionId: p.id,
      })),
    );

    const passwordHash = await bcrypt.hash(testPassword, 10);

    const adminUser = await userRepo.save(
      userRepo.create({
        username: 'e2e_admin',
        email: 'admin@e2e.test',
        firstName: 'E2E',
        lastName: 'Admin',
        password: passwordHash,
        isActive: true,
        isApproved: true,
        roleId: BasicRoles.Admin,
      }),
    );
    const u1 = await userRepo.save(
      userRepo.create({
        username: 'e2e_user1',
        email: 'user1@e2e.test',
        firstName: 'E2E',
        lastName: 'UserOne',
        password: passwordHash,
        isActive: true,
        isApproved: true,
        roleId: BasicRoles.User,
      }),
    );
    const u2 = await userRepo.save(
      userRepo.create({
        username: 'e2e_user2',
        email: 'user2@e2e.test',
        firstName: 'E2E',
        lastName: 'UserTwo',
        password: passwordHash,
        isActive: true,
        isApproved: true,
        roleId: BasicRoles.User,
      }),
    );
    user1Id = u1.id;
    user2Id = u2.id;

    // Authenticate via real sign-in endpoints to get real JWT tokens
    const httpServer = app.getHttpServer() as Parameters<typeof request>[0];
    const adminSignIn = await request(httpServer)
      .post('/api/auth/sign-in')
      .send({ usernameOrEmail: adminUser.email, password: testPassword });
    expect(adminSignIn.status).toBe(200);
    adminToken = (adminSignIn.body as { access_token: string }).access_token;

    const u1SignIn = await request(httpServer)
      .post('/api/client-auth/sign-in')
      .send({ email: 'user1@e2e.test', password: testPassword });
    expect(u1SignIn.status).toBe(200);
    user1Token = (u1SignIn.body as { access_token: string }).access_token;

    const u2SignIn = await request(httpServer)
      .post('/api/client-auth/sign-in')
      .send({ email: 'user2@e2e.test', password: testPassword });
    expect(u2SignIn.status).toBe(200);
    user2Token = (u2SignIn.body as { access_token: string }).access_token;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (adminConn) {
      if (
        tempDbName.startsWith('instanct_e2e_tmp_') &&
        tempDbName !== originalDbName
      ) {
        await adminConn.query(`DROP DATABASE IF EXISTS \`${tempDbName}\``);
      }
      await adminConn.end();
    }
  });

  const server = () => app!.getHttpServer() as Parameters<typeof request>[0];

  it('allows public endpoints without a token and rejects protected ones with 401', async () => {
    expect((await request(server()).get('/api/app/health')).status).toBe(200);
    expect((await request(server()).get('/api/app/version')).status).toBe(200);
    expect((await request(server()).get('/api/ref-type/all')).status).toBe(200);

    expect((await request(server()).get('/api/admin/user/list')).status).toBe(
      401,
    );
    expect((await request(server()).get('/api/admin/role/list')).status).toBe(
      401,
    );
    expect((await request(server()).get('/api/current-user')).status).toBe(401);
  });

  it('allows Admin on admin endpoints and blocks User with 403', async () => {
    const adminPaths = [
      '/api/admin/user/list',
      '/api/admin/role/list',
      '/api/admin/permission/list',
      '/api/admin/logger/list',
      '/api/admin/experimental-geolocation',
      '/api/app/storage',
      '/api/requests/list',
    ];

    for (const url of adminPaths) {
      const adminRes = await request(server())
        .get(url)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);

      const userRes = await request(server())
        .get(url)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(userRes.status).toBe(403);
    }
  });

  it('immediately blocks deactivated user token and restores access on reactivation', async () => {
    const before = await request(server())
      .get('/api/current-user')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(before.status).toBe(200);

    const deactivate = await request(server())
      .put(`/api/admin/user/deactivate/${user2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deactivate.status).toBe(200);

    const whileInactive = await request(server())
      .get('/api/current-user')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(whileInactive.status).toBe(403);

    const activate = await request(server())
      .put(`/api/admin/user/activate/${user2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(activate.status).toBe(200);

    const after = await request(server())
      .get('/api/current-user')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(after.status).toBe(200);
  });

  it('enforces owner-only access for experience and device endpoints', async () => {
    const createOwnExp = await request(server())
      .post(`/api/experience/user/${user1Id}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        title: 'Backend Engineer',
        company: 'Instanct',
        startDate: '2024-01-01',
        workType: 'Full-Time',
        locationType: 'Remote',
      });
    expect(createOwnExp.status).toBe(201);
    const expId = (createOwnExp.body as { id: number }).id;

    const createOtherExp = await request(server())
      .post(`/api/experience/user/${user2Id}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        title: 'Hacker',
        company: 'Nope',
        startDate: '2024-01-01',
        workType: 'Full-Time',
        locationType: 'Remote',
      });
    expect(createOtherExp.status).toBe(403);

    const otherUpdate = await request(server())
      .put(`/api/experience/${expId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ title: 'Tampered' });
    expect(otherUpdate.status).toBe(403);

    const ownUpdate = await request(server())
      .put(`/api/experience/${expId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ title: 'Senior Backend Engineer' });
    expect(ownUpdate.status).toBe(200);

    const otherDevices = await request(server())
      .get(`/api/auth/devices?userId=${user1Id}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(otherDevices.status).toBe(403);

    const adminDevices = await request(server())
      .get(`/api/auth/devices?userId=${user1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDevices.status).toBe(200);
  });

  it('enforces granular DESTROY_USER permission when revoked from Admin role', async () => {
    const rolePermRepo = dataSource!.getRepository(RolePermissionEntity);

    await rolePermRepo.delete({
      roleId: BasicRoles.Admin,
      permissionId: BasicPermissions.DESTROY_USER,
    });

    const denied = await request(server())
      .delete(`/api/admin/user/destroy/${user2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(denied.status).toBe(403);

    await rolePermRepo.save({
      roleId: BasicRoles.Admin,
      permissionId: BasicPermissions.DESTROY_USER,
    });

    const allowed = await request(server())
      .delete(`/api/admin/user/destroy/${user2Id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).not.toBe(403);
  });
});
