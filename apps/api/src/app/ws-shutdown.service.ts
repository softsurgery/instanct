import { BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Namespace, Server } from 'socket.io';
import { GeolocationGateway } from 'src/modules/geolocation/gateways/geolocation.gateway';

const SOCKET_FLUSH_DELAY_MS = 150;
const SOCKET_CLOSE_TIMEOUT_MS = 5000;

@Injectable()
export class WsShutdownService implements BeforeApplicationShutdown {
  private readonly logger = new Logger(WsShutdownService.name);
  private draining = false;

  constructor(private readonly moduleRef: ModuleRef) {}

  async beforeApplicationShutdown(signal?: string): Promise<void> {
    if (this.draining) return;
    this.draining = true;

    const io = this.resolveRootSocketServer();
    if (!io) return;

    const namespaces = this.getNamespaces(io);
    this.logger.log(
      `Draining Socket.IO server (${namespaces.length} namespace(s)) on ${signal ?? 'shutdown'}`,
    );

    for (const nsp of namespaces) {
      nsp.emit('server:restarting', { reason: signal ?? 'shutdown' });
    }

    await new Promise((resolve) => setTimeout(resolve, SOCKET_FLUSH_DELAY_MS));

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        new Promise<void>((resolve) => {
          void io.close(() => resolve());
        }),
        new Promise<void>((resolve) => {
          timer = setTimeout(() => {
            this.logger.warn(
              `Socket.IO close timed out after ${SOCKET_CLOSE_TIMEOUT_MS}ms`,
            );
            resolve();
          }, SOCKET_CLOSE_TIMEOUT_MS);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private resolveRootSocketServer(): Server | undefined {
    try {
      const gateway = this.moduleRef.get(GeolocationGateway, {
        strict: false,
      });
      const candidate = gateway?.server as unknown as
        (Partial<Server> & { server?: Server }) | undefined;
      if (!candidate) return undefined;
      if (candidate.server && typeof candidate.server.close === 'function') {
        return candidate.server;
      }
      if (typeof candidate.close === 'function') {
        return candidate as Server;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  private getNamespaces(io: Server): Namespace[] {
    const nsps = (io as unknown as { _nsps?: Map<string, Namespace> })._nsps;
    return nsps ? Array.from(nsps.values()) : [];
  }
}
