import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { AbstractUserRepository } from '@softsurgery/nsa-um/repositories/abstract-user.repository';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class UserRepository extends AbstractUserRepository<UserEntity> {
  constructor(
    @InjectRepository(UserEntity)
    userRepository: Repository<UserEntity>,
    txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {
    super(userRepository, txHost);
  }

  async findUserUploadIds(id: string): Promise<number[]> {
    const rows = (await this.rawQuery(
      'SELECT uploadId FROM user_uploads WHERE userId = ?',
      [id],
    )) as Array<{ uploadId?: number | null }>;
    return rows
      .map((row) => row.uploadId)
      .filter((uploadId): uploadId is number => typeof uploadId === 'number');
  }

  override async destroy(id: string): Promise<void> {
    // Requests reference sessions, so delete request rows before base relations delete sessions.
    // Remove receiver links for this user and any requests sent by this user or left without receivers.
    await this.rawQuery(
      'DELETE FROM request_receivers_users WHERE receiverUserId = ? OR requestId IN (SELECT id FROM (SELECT r.id FROM requests r INNER JOIN sessions s ON r.sessionId = s.id WHERE s.userId = ?) AS req_ids)',
      [id, id],
    );
    await this.rawQuery(
      'DELETE FROM requests WHERE sessionId IN (SELECT id FROM sessions WHERE userId = ?) OR NOT EXISTS (SELECT 1 FROM request_receivers_users rru WHERE rru.requestId = requests.id)',
      [id],
    );

    // System reports
    await this.rawQuery(
      'DELETE FROM bug_interested_users WHERE userId = ? OR bugId IN (SELECT id FROM (SELECT id FROM bugs WHERE userId = ?) AS bug_ids)',
      [id, id],
    );
    await this.rawQuery('DELETE FROM bugs WHERE userId = ?', [id]);
    await this.rawQuery('DELETE FROM feedback WHERE userId = ?', [id]);

    // Geolocation, profile, social & uploads
    await this.rawQuery('DELETE FROM geolocations WHERE userId = ?', [id]);
    await this.rawQuery('DELETE FROM experiences WHERE userId = ?', [id]);
    await this.rawQuery('DELETE FROM educations WHERE userId = ?', [id]);
    await this.rawQuery(
      'DELETE FROM follows WHERE followerId = ? OR followingId = ?',
      [id, id],
    );
    await this.rawQuery(
      'DELETE FROM `user-bookmarks` WHERE userId = ? OR bookmarkId = ?',
      [id, id],
    );
    await this.rawQuery(
      'DELETE FROM `user-blocks` WHERE userId = ? OR blockedUserId = ?',
      [id, id],
    );
    await this.rawQuery('DELETE FROM user_uploads WHERE userId = ?', [id]);
    await this.rawQuery('DELETE FROM `user-industries` WHERE userId = ?', [id]);

    await super.destroy(id);
  }
}
