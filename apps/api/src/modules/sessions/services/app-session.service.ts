import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { SessionRepository } from '@softsurgery/nsa-sessions/repositories/session.repository';
import { SessionService } from '@softsurgery/nsa-sessions/services/session.service';
import { AppSessionEntity } from '../entities/app-session.entity';
import { AppSessionRepository } from '../repositories/app-session.repository';

@Injectable()
export class AppSessionService extends SessionService {
  constructor(
    private readonly appSessionRepository: AppSessionRepository,
    moduleRef: ModuleRef,
  ) {
    super(appSessionRepository as unknown as SessionRepository, moduleRef);
  }

  override async updateDetails(
    id: number,
    dto: Partial<AppSessionEntity>,
  ): Promise<AppSessionEntity | null> {
    const session = await this.appSessionRepository.findOneById(id);
    if (!session) throw new Error('Session not found');

    const updateData: Partial<AppSessionEntity> = {
      plannedEnd: dto.plannedEnd,
      payload: dto.payload,
    };

    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.latitude !== undefined) updateData.latitude = dto.latitude;
    if (dto.longitude !== undefined) updateData.longitude = dto.longitude;

    return this.appSessionRepository.update(id, updateData);
  }
}
