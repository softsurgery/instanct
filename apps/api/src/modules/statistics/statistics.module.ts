import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppSessionEntity } from 'src/modules/sessions/entities/app-session.entity';
import { SessionStatisticsService } from './services/session-statistics.service';

@Module({
  imports: [TypeOrmModule.forFeature([AppSessionEntity])],
  providers: [SessionStatisticsService],
  exports: [SessionStatisticsService],
})
export class StatisticsModule {}
