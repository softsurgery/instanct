import {
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { StorageService } from '@softsurgery/nsa-storage/services/storage.service';

const HEALTH_DB_TIMEOUT_MS = 2000;

@Injectable()
export class AppService {
  private version: string | undefined;

  constructor(
    private readonly storageService: StorageService,
    @Optional() private readonly dataSource?: DataSource,
  ) {}

  async getHealth() {
    await this.checkDatabase();

    return {
      message: 'ok',
      database: this.dataSource ? 'up' : 'unconfigured',
      timestamp: new Date().toISOString(),
    };
  }

  private async checkDatabase(): Promise<void> {
    if (!this.dataSource) return;

    if (!this.dataSource.isInitialized) {
      throw new ServiceUnavailableException({
        message: 'error',
        database: 'down',
        timestamp: new Date().toISOString(),
      });
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Database healthcheck timeout')),
            HEALTH_DB_TIMEOUT_MS,
          );
        }),
      ]);
    } catch {
      throw new ServiceUnavailableException({
        message: 'error',
        database: 'down',
        timestamp: new Date().toISOString(),
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  getStorageType() {
    return this.storageService.getStorageType();
  }

  getVersion() {
    return {
      version: this.readVersion(),
    };
  }

  private readVersion() {
    if (this.version) return this.version;

    const candidates = [
      join(__dirname, '../../package.json'),
      join(process.cwd(), 'package.json'),
    ];

    for (const file of candidates) {
      try {
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
          name?: string;
          version?: string;
        };
        if (parsed.name === 'instanct-api' && parsed.version) {
          this.version = parsed.version;
          return this.version;
        }
      } catch {
        continue;
      }
    }

    this.version = 'unknown';
    return this.version;
  }
}
