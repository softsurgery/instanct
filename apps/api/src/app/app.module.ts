import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { WsShutdownService } from './ws-shutdown.service';
import { OtaUpdatesModule } from '@softsurgery/ota-updates';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { config } from 'src/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TypeOrmConfigService } from '@softsurgery/nsa-database';
import { ClsModule } from 'nestjs-cls';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from '@softsurgery/nsa-database';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailModule } from '@softsurgery/nsa-mail/mail.module';
import { resolveMX } from '@softsurgery/nsa-mail/utils/mx-resolve.util';
import { RouterModule } from 'src/routers/router.module';
import { SeedersModule } from 'src/seeders/seeders.module';
import { StorageModule } from '@softsurgery/nsa-storage/storage.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { PermissionEvaluationDryRunInterceptor } from 'src/modules/users/interceptors/permission-evaluation-dry-run.interceptor';
import { SentryModule } from '@sentry/nestjs/setup';
import { SentryCatchAllFilter } from '@softsurgery/nsa-sentry/sentry-catch-all.filter';

@Module({
  imports: [
    SentryModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    ConfigModule.forRoot({
      load: config,
      isGlobal: true,
      cache: true,
      envFilePath: [
        process.env.NODE_ENV ? `.env.${process.env.NODE_ENV}` : '',
        '.env',
      ].filter(Boolean),
    }),
    TypeOrmModule.forRootAsync({
      useClass: TypeOrmConfigService,
    }),
    ClsModule.forRoot({
      plugins: [
        new ClsPluginTransactional({
          imports: [TypeOrmModule],
          adapter: new TransactionalAdapterTypeOrm({
            dataSourceToken: DataSource,
          }),
        }),
      ],
    }),
    DatabaseModule,
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
    ScheduleModule.forRoot(),
    MailerModule.forRootAsync({
      useFactory: async () => {
        try {
          const email = process.env.SMTP_USER;
          if (!email) throw new Error('SMTP_USER is not set');

          let host = process.env.SMTP_HOST;
          let port = Number(process.env.SMTP_PORT);
          const domain = process.env.SMTP_HOST || '';
          if (!host) {
            const resolvedMx = await resolveMX(domain);
            host = resolvedMx.host;
            port = resolvedMx.port;
          }
          return {
            transport: {
              host,
              port,
              secure: process.env.SMTP_SECURE === 'true',
              auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              },
              tls: {
                rejectUnauthorized:
                  process.env.SMTP_REJECT_UNAUTHORIZED === 'true',
              },
            },
            defaults: {
              from: `"No Reply" <${process.env.SMTP_USER}>`,
            },
          };
        } catch (error: unknown) {
          const errMsg = error instanceof Error ? error.message : String(error);
          console.error('⚠️ Failed to configure mailer:', errMsg);

          // Return a "disabled" mailer config to prevent startup crash
          return {
            transport: {
              jsonTransport: true, // mailer will just log messages instead of sending
            },
            defaults: {
              from: '"Mail Disabled" <noreply@example.com>',
            },
          };
        }
      },
    }),
    SeedersModule,
    MailModule,
    RouterModule.forRoot(),
    StorageModule,
    OtaUpdatesModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        storageDir: configService.get<string>('EXPO_UPDATES_DIR'),
        uploadToken: configService.get<string>('EXPO_UPDATES_UPLOAD_TOKEN'),
        publicUrl:
          configService.get<string>('EXPO_UPDATES_PUBLIC_URL') ||
          configService.get<string>('app.publicUrl'),
        privateKey: configService.get<string>('EXPO_UPDATES_PRIVATE_KEY'),
        appName: 'Instanct',
        appSlug: 'instanct-mobile-app',
      }),
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    WsShutdownService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: PermissionEvaluationDryRunInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: SentryCatchAllFilter,
    },
  ],
})
export class AppModule {}
