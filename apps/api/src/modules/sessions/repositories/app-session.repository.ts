import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { DatabaseAbstractRepository } from '@softsurgery/nsa-database';
import { AppSessionEntity } from '../entities/app-session.entity';

@Injectable()
export class AppSessionRepository extends DatabaseAbstractRepository<AppSessionEntity> {
  constructor(
    @InjectRepository(AppSessionEntity)
    private readonly appSessionRepository: Repository<AppSessionEntity>,
    txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {
    super(appSessionRepository, txHost);
  }
}
