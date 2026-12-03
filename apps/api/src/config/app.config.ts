import { registerAs } from '@nestjs/config';
import { parseCorsOrigins } from '@softsurgery/nsa-helpers/cors';

export default registerAs('app', (): Record<string, unknown> => ({
  name: process.env.APP_NAME ?? 'Instanct API Server',
  globalPrefix: process.env.API_PREFIX ?? '/api',
  publicUrl: process.env.APP_PUBLIC_URL ?? '',
  timezone: process.env.TZ ?? undefined,
  cors: {
    origins: parseCorsOrigins(process.env.CORS_ORIGINS),
    debug: process.env.DEBUG_CORS === 'true',
  },
  http: {
    enable: process.env.HTTP_ENABLE === 'true',
    host: process.env.APP_HOST ?? 'localhost',
    port: process.env.APP_PORT ? Number.parseInt(process.env.APP_PORT) : 80,
    secure: process.env.APP_SECURE === 'true',
  },

  jobEnable: process.env.JOB_ENABLE === 'true',
  uploadPath: process.env.UPLOAD_PATH ?? '/upload',

  jwt: {
    secret: process.env.JWT_SECRET ?? 'secret',
    accessExpiration: process.env.JWT_ACCESS_EXPIRATION ?? '1d',
    refreshExpiration: process.env.JWT_REFRESH_EXPIRATION ?? '3d',
  },
}));
