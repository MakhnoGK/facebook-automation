import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';

@Injectable()
export class NotificationsAdminRepository {
  constructor(
    @InjectRepository(NotificationPreferenceEntity)
    private readonly preferencesRepository: Repository<NotificationPreferenceEntity>,
  ) {}

  async findAllPreferences(): Promise<NotificationPreferenceEntity[]> {
    return this.preferencesRepository.find({ order: { eventKey: 'ASC' } });
  }

  async findPreference(
    eventKey: string,
  ): Promise<NotificationPreferenceEntity | null> {
    return this.preferencesRepository.findOne({ where: { eventKey } });
  }

  async upsertPreference(
    entity: NotificationPreferenceEntity,
  ): Promise<NotificationPreferenceEntity> {
    return this.preferencesRepository.save(entity);
  }
}
