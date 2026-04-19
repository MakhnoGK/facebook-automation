import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationLogEntity } from './entities/notification-log.entity';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';

export interface CreateNotificationLogInput {
  eventKey: string;
  channel: string;
  status: 'sent' | 'failed' | 'skipped' | 'throttled';
  dedupKey?: string;
  payload?: Record<string, unknown>;
  error?: string;
}

@Injectable()
export class NotificationsRepository {
  constructor(
    @InjectRepository(NotificationPreferenceEntity)
    private readonly preferencesRepository: Repository<NotificationPreferenceEntity>,
    @InjectRepository(NotificationLogEntity)
    private readonly logsRepository: Repository<NotificationLogEntity>,
  ) {}

  async findPreference(
    eventKey: string,
  ): Promise<NotificationPreferenceEntity | null> {
    return this.preferencesRepository.findOne({
      where: { eventKey },
    });
  }

  async createLog(input: CreateNotificationLogInput): Promise<NotificationLogEntity> {
    const log = this.logsRepository.create({
      eventKey: input.eventKey,
      channel: input.channel,
      status: input.status,
      dedupKey: input.dedupKey ?? null,
      payload: input.payload ?? null,
      error: input.error ?? null,
    });

    return this.logsRepository.save(log);
  }
}
