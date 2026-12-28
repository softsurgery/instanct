import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionModule } from '@softsurgery/nsa-sessions/sessions.module';
import { AppSessionEntity } from './entities/app-session.entity';
import { AppSessionRepository } from './repositories/app-session.repository';
import { AppSessionService } from './services/app-session.service';

@Module({
  imports: [SessionModule, TypeOrmModule.forFeature([AppSessionEntity])],
  providers: [AppSessionRepository, AppSessionService],
  exports: [SessionModule, AppSessionRepository, AppSessionService],
})
export class AppSessionsModule {}
