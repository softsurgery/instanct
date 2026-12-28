import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { SessionRepository } from '@softsurgery/nsa-sessions/repositories/session.repository';
import { SessionService } from '@softsurgery/nsa-sessions/services/session.service';
import { RequestEntity } from 'src/modules/requests/entities/request.entity';
import { UserBookmarkEntity } from 'src/modules/users/entities/user-bookmark.entity';
import { AppSessionEntity } from '../entities/app-session.entity';
import { AppSessionRepository } from '../repositories/app-session.repository';
import { ResponseSessionTimelineEntryDto } from '../dtos/session-timeline.dto';
import { SessionTimelineEventKind } from '../enums/session-timeline-event-kind.enum';
import { toDto } from '@softsurgery/nsa-database';
import { ResponseUserDto } from 'src/modules/users/dtos/user/response-user.dto';
import { ResponseRequestDto } from 'src/modules/requests/dtos/response-request.dto';

@Injectable()
export class AppSessionService extends SessionService {
  constructor(
    private readonly appSessionRepository: AppSessionRepository,
    @InjectRepository(RequestEntity)
    private readonly requestRepository: Repository<RequestEntity>,
    @InjectRepository(UserBookmarkEntity)
    private readonly bookmarkRepository: Repository<UserBookmarkEntity>,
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

  async getTimeline(
    id: number,
    userId?: string,
  ): Promise<ResponseSessionTimelineEntryDto[]> {
    const session = await this.appSessionRepository.findOneById(id);
    if (!session) throw new NotFoundException('Session not found');

    if (userId && session.userId && session.userId !== userId) {
      throw new ForbiddenException('You do not have access to this session');
    }

    const ownerId = session.userId ?? userId;
    const windowStart = session.plannedStart ?? session.createdAt;
    const windowEnd = session.ended ?? session.plannedEnd ?? new Date();

    const outgoingRequests = await this.requestRepository.find({
      where: { sessionId: session.id },
      relations: ['session', 'session.user', 'receivers'],
      order: { createdAt: 'ASC' },
    });

    const incomingRequests = ownerId
      ? await this.requestRepository
          .createQueryBuilder('request')
          .leftJoinAndSelect('request.session', 'session')
          .leftJoinAndSelect('session.user', 'sender')
          .leftJoinAndSelect('sender.picture', 'senderPicture')
          .leftJoinAndSelect('request.receivers', 'receiver')
          .where('receiver.id = :ownerId', { ownerId })
          .andWhere('request.createdAt BETWEEN :windowStart AND :windowEnd', {
            windowStart,
            windowEnd,
          })
          .orderBy('request.createdAt', 'ASC')
          .getMany()
      : [];

    const bookmarks = ownerId
      ? await this.bookmarkRepository.find({
          where: {
            userId: ownerId,
            createdAt: Between(windowStart, windowEnd),
          },
          relations: ['bookmark'],
          order: { createdAt: 'ASC' },
        })
      : [];

    const entries: ResponseSessionTimelineEntryDto[] = [];

    if (session.plannedStart) {
      entries.push({
        id: `start-${session.id}`,
        kind: SessionTimelineEventKind.START,
        timestamp: session.plannedStart,
      });
    }

    for (const request of outgoingRequests) {
      if (!request.createdAt) continue;
      const firstReceiver = request.receivers?.[0];
      entries.push({
        id: `outgoing-${request.id}`,
        kind: SessionTimelineEventKind.OUTGOING_REQUEST,
        timestamp: request.createdAt,
        user: firstReceiver ? toDto(ResponseUserDto, firstReceiver) : undefined,
        request: toDto(ResponseRequestDto, request),
      });
    }

    for (const request of incomingRequests) {
      if (!request.createdAt) continue;
      const sender = request.session?.user;
      entries.push({
        id: `incoming-${request.id}`,
        kind: SessionTimelineEventKind.INCOMING_REQUEST,
        timestamp: request.createdAt,
        user: sender ? toDto(ResponseUserDto, sender) : undefined,
        request: toDto(ResponseRequestDto, request),
      });
    }

    for (const bookmark of bookmarks) {
      if (!bookmark.createdAt) continue;
      entries.push({
        id: `bookmark-${bookmark.id}`,
        kind: SessionTimelineEventKind.BOOKMARK,
        timestamp: bookmark.createdAt,
        user: bookmark.bookmark
          ? toDto(ResponseUserDto, bookmark.bookmark)
          : undefined,
      });
    }

    const endTimestamp = session.ended ?? session.plannedEnd;
    if (endTimestamp) {
      entries.push({
        id: `end-${session.id}`,
        kind: session.ended
          ? SessionTimelineEventKind.END
          : SessionTimelineEventKind.SCHEDULED_END,
        timestamp: endTimestamp,
      });
    }

    return entries.sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }
}
