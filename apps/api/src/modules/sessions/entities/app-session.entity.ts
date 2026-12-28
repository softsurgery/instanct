import { ChildEntity, Column } from 'typeorm';
import { SessionEntity } from '@softsurgery/nsa-sessions/entities/session.entity';

@ChildEntity('AppSessionEntity')
export class AppSessionEntity extends SessionEntity {
  @Column({ type: 'varchar', length: 255, nullable: true })
  title?: string;

  @Column({ type: 'double', nullable: true })
  latitude?: number;

  @Column({ type: 'double', nullable: true })
  longitude?: number;
}
