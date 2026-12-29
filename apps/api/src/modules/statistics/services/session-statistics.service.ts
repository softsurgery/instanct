import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SessionStatus } from '@softsurgery/nsa-sessions/enums/session-status.enum';
import { SessionType } from '@softsurgery/nsa-sessions/enums/session-type.registry';
import { AppSessionEntity } from 'src/modules/sessions/entities/app-session.entity';
import { ResponseSessionStatisticsDto } from '../dtos/session-statistics.dto';

@Injectable()
export class SessionStatisticsService {
  constructor(
    @InjectRepository(AppSessionEntity)
    private readonly sessionRepository: Repository<AppSessionEntity>,
  ) {}

  async getSessionStatistics(
    userId?: string,
    sessionType?: SessionType,
  ): Promise<ResponseSessionStatisticsDto> {
    if (!userId) {
      return { total: 0, completed: 0, totalDurationMs: 0 };
    }

    const where: { userId: string; sessionType?: SessionType } = { userId };
    if (sessionType) {
      where.sessionType = sessionType;
    }

    const sessions = await this.sessionRepository.find({ where });

    let completed = 0;
    let totalDurationMs = 0;

    for (const session of sessions) {
      if (session.status === SessionStatus.COMPLETED) {
        completed += 1;
      }

      const start = session.plannedStart;
      const end = session.ended ?? session.plannedEnd;
      if (start && end) {
        const diffMs = new Date(end).getTime() - new Date(start).getTime();
        if (diffMs > 0) {
          totalDurationMs += diffMs;
        }
      }
    }

    return {
      total: sessions.length,
      completed,
      totalDurationMs,
    };
  }
}
